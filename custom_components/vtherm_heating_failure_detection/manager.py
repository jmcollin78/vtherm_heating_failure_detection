"""Heating and cooling failure detection feature manager."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.exceptions import TemplateError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.template import Template
from vtherm_api.const import EventType
from vtherm_api.log_collector import get_vtherm_logger, write_event_log

from .config_store import resolve_effective
from .const import (
    CONF_ACTIVATION_TEMPLATE,
    CONF_COOLING_PERCENT_THRESHOLD,
    CONF_DELAY_MINUTES,
    CONF_ENABLED,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    DEFAULT_COOLING_PERCENT_THRESHOLD,
    DEFAULT_DELAY_MINUTES,
    DEFAULT_HEATING_PERCENT_THRESHOLD,
    DEFAULT_TEMPERATURE_DELTA,
    DOMAIN,
    FAILURE_TYPE_COOLING,
    FAILURE_TYPE_HEATING,
    MANAGER_ATTRIBUTES_KEY,
    MANAGER_NAME,
    SIGNAL_MANAGER_UPDATED,
)

_LOGGER = get_vtherm_logger(__name__)

# Modes for which the detection algorithm is evaluated (see design decision 1).
DETECTION_HVAC_MODES = frozenset({"heat", "cool"})


@dataclass
class _FailureTracking:
    """State of one failure-type tracking period."""

    started_at: datetime | None = None
    baseline_temperature: float | None = None
    last_measured_at: datetime | None = None
    is_tracking: bool = False

    def start(self, now: datetime, temperature: float) -> None:
        """Begin a new tracking period from the given instant and temperature."""
        self.started_at = now
        self.baseline_temperature = temperature
        self.last_measured_at = now
        self.is_tracking = True

    def clear(self) -> None:
        """Abandon the current tracking period."""
        self.started_at = None
        self.baseline_temperature = None
        self.last_measured_at = None
        self.is_tracking = False


class HeatingFailureManager:
    """Detect insufficient temperature response to heating or cooling output."""

    def __init__(self, thermostat: Any, hass: HomeAssistant) -> None:
        self._thermostat = thermostat
        self._hass = hass
        self._configured = False
        self._heating_threshold = DEFAULT_HEATING_PERCENT_THRESHOLD
        self._cooling_threshold = DEFAULT_COOLING_PERCENT_THRESHOLD
        self._delay_minutes = DEFAULT_DELAY_MINUTES
        self._temperature_delta = DEFAULT_TEMPERATURE_DELTA
        self._template: Template | None = None
        self._heating_state = STATE_UNAVAILABLE
        self._cooling_state = STATE_UNAVAILABLE
        self._heating_tracking = _FailureTracking()
        self._cooling_tracking = _FailureTracking()
        self._listeners: list[CALLBACK_TYPE] = []

    @property
    def name(self) -> str:
        """Return the stable manager name used by the TPI handler."""
        return MANAGER_NAME

    @property
    def hass(self) -> HomeAssistant:
        """Return Home Assistant."""
        return self._hass

    @property
    def is_configured(self) -> bool:
        """Return whether detection has effective settings."""
        return self._configured

    @property
    def is_detected(self) -> bool:
        """Return whether either failure is active."""
        return self.is_failure_detected

    @property
    def is_failure_detected(self) -> bool:
        """Return whether a heating or cooling failure is active."""
        return self._heating_state == STATE_ON or self._cooling_state == STATE_ON

    @property
    def is_heating_failure_detected(self) -> bool:
        """Return whether a heating failure is active."""
        return self._heating_state == STATE_ON

    @property
    def is_cooling_failure_detected(self) -> bool:
        """Return whether a cooling failure is active."""
        return self._cooling_state == STATE_ON

    def post_init(self, entry_infos: dict[str, Any]) -> None:
        """Load the resolved plugin settings of this thermostat.

        The resolution is the one of :mod:`config_store`: the dedicated entry
        when it exists, the global entry otherwise. A thermostat that no entry
        covers receives no manager, so the branch below clears any state this
        instance may have published.
        """
        del entry_infos
        effective = resolve_effective(self._hass, self._thermostat.unique_id)
        config = effective.values
        if not effective.has_entry or not config.get(CONF_ENABLED, True):
            self._configured = False
            self._heating_state = STATE_UNAVAILABLE
            self._cooling_state = STATE_UNAVAILABLE
            self._heating_tracking.clear()
            self._cooling_tracking.clear()
            self._hass.data.get(DOMAIN, {}).get("managers", {}).pop(
                self._thermostat.unique_id, None
            )
            return
        self._configured = True
        self._heating_threshold = float(config[CONF_HEATING_PERCENT_THRESHOLD])
        self._cooling_threshold = float(config[CONF_COOLING_PERCENT_THRESHOLD])
        self._delay_minutes = int(config[CONF_DELAY_MINUTES])
        self._temperature_delta = float(config[CONF_TEMPERATURE_DELTA])
        template = config.get(CONF_ACTIVATION_TEMPLATE)
        self._template = Template(template, self._hass) if template else None
        self._heating_state = STATE_UNKNOWN
        self._cooling_state = STATE_UNKNOWN
        self._heating_tracking.clear()
        self._cooling_tracking.clear()
        self._hass.data.setdefault(DOMAIN, {}).setdefault("managers", {})[
            self._thermostat.unique_id
        ] = self

    async def start_listening(self, force: bool = False) -> None:
        """Implement the generic manager lifecycle; no listeners are required."""
        del force

    def stop_listening(self) -> None:
        """Release registered callbacks."""
        while self._listeners:
            self._listeners.pop()()
        managers = self._hass.data.get(DOMAIN, {}).get("managers", {})
        if managers.get(self._thermostat.unique_id) is self:
            managers.pop(self._thermostat.unique_id, None)

    def add_listener(self, func: CALLBACK_TYPE) -> None:
        """Register a callback released on stop."""
        self._listeners.append(func)

    def restore_state(self, old_state: Any) -> None:
        """Detection state is deliberately recomputed after restart."""
        del old_state

    async def refresh_state(self) -> bool:
        """Run one detection cycle and return the active failure state."""
        if not self._configured or not getattr(self._thermostat, "has_prop", False):
            return False
        if str(self._thermostat.requested_hvac_mode).lower() == "off":
            was_detected = self.is_failure_detected
            self._reset_all(STATE_OFF)
            if was_detected:
                self._publish_update()
            return False
        if not self._is_template_enabled():
            now_temperature = self._thermostat.current_temperature or 0.0
            on_percent = self._thermostat.on_percent or 0.0
            if self._heating_state == STATE_ON:
                self._set_state(
                    FAILURE_TYPE_HEATING,
                    STATE_OFF,
                    on_percent,
                    0.0,
                    now_temperature,
                )
            if self._cooling_state == STATE_ON:
                self._set_state(
                    FAILURE_TYPE_COOLING,
                    STATE_OFF,
                    on_percent,
                    0.0,
                    now_temperature,
                )
            self._reset_all(STATE_OFF)
            self._publish_update()
            return False

        now = self._thermostat.now
        temperature = self._thermostat.current_temperature
        on_percent = self._thermostat.on_percent
        if temperature is None or on_percent is None:
            return False

        if str(self._thermostat.vtherm_hvac_mode).lower() in DETECTION_HVAC_MODES:
            self._check_heating(now, temperature, on_percent)
            self._check_cooling(now, temperature, on_percent)
        if self._heating_state == STATE_UNKNOWN:
            self._heating_state = STATE_OFF
        if self._cooling_state == STATE_UNKNOWN:
            self._cooling_state = STATE_OFF
        self._publish_update()
        return self.is_failure_detected

    def _check_heating(
        self, now: datetime, temperature: float, on_percent: float
    ) -> None:
        tracking = self._heating_tracking
        if on_percent < self._heating_threshold:
            if tracking.is_tracking and self._heating_state == STATE_ON:
                self._set_state(
                    FAILURE_TYPE_HEATING, STATE_OFF, on_percent, 0.0, temperature
                )
            tracking.clear()
            return
        if not tracking.is_tracking:
            tracking.start(now, temperature)
            return
        tracking.last_measured_at = now
        if now - tracking.started_at < timedelta(minutes=self._delay_minutes):
            return
        difference = temperature - (tracking.baseline_temperature or temperature)
        if difference < self._temperature_delta:
            self._set_state(
                FAILURE_TYPE_HEATING, STATE_ON, on_percent, difference, temperature
            )
        else:
            self._set_state(
                FAILURE_TYPE_HEATING, STATE_OFF, on_percent, difference, temperature
            )
            tracking.start(now, temperature)

    def _check_cooling(
        self, now: datetime, temperature: float, on_percent: float
    ) -> None:
        tracking = self._cooling_tracking
        if on_percent > self._cooling_threshold:
            if tracking.is_tracking and self._cooling_state == STATE_ON:
                self._set_state(
                    FAILURE_TYPE_COOLING, STATE_OFF, on_percent, 0.0, temperature
                )
            tracking.clear()
            return
        if not tracking.is_tracking:
            tracking.start(now, temperature)
            return
        tracking.last_measured_at = now
        if now - tracking.started_at < timedelta(minutes=self._delay_minutes):
            return
        difference = temperature - (tracking.baseline_temperature or temperature)
        if difference > self._temperature_delta:
            self._set_state(
                FAILURE_TYPE_COOLING, STATE_ON, on_percent, difference, temperature
            )
        else:
            self._set_state(
                FAILURE_TYPE_COOLING, STATE_OFF, on_percent, difference, temperature
            )
            tracking.start(now, temperature)

    def _set_state(
        self,
        failure_type: str,
        state: str,
        on_percent: float,
        difference: float,
        temperature: float,
    ) -> None:
        attribute = (
            "_heating_state"
            if failure_type == FAILURE_TYPE_HEATING
            else "_cooling_state"
        )
        old_state = getattr(self, attribute)
        if old_state == state:
            return
        setattr(self, attribute, state)
        if state == STATE_ON:
            _LOGGER.warning(
                "%s - %s failure detected: on_percent=%.0f%%, temperature_difference=%.2f°C",
                self._thermostat,
                failure_type,
                on_percent * 100,
                difference,
            )
        elif old_state == STATE_ON:
            _LOGGER.info(
                "%s - %s failure resolved: on_percent=%.0f%%, temperature_difference=%.2f°C",
                self._thermostat,
                failure_type,
                on_percent * 100,
                difference,
            )

        if state != STATE_ON and old_state != STATE_ON:
            return
        event = f"{failure_type}_failure_{'start' if state == STATE_ON else 'end'}"
        self._send_event(event, failure_type, on_percent, difference, temperature)

    def _send_event(
        self,
        event: str,
        failure_type: str,
        on_percent: float,
        difference: float,
        temperature: float,
    ) -> None:
        diagnosis = (
            self._diagnose(failure_type)
            if event.endswith("start")
            else self._empty_diagnosis()
        )
        write_event_log(
            _LOGGER,
            self._thermostat,
            f"{failure_type.title()} failure {event.rsplit('_', 1)[-1]}: on_percent={on_percent * 100:.0f}%",
        )
        self._thermostat.send_event(
            EventType.HEATING_FAILURE_EVENT,
            {
                "type": event,
                "failure_type": failure_type,
                "on_percent": on_percent,
                "temperature_difference": difference,
                "current_temp": temperature,
                "target_temp": self._thermostat.target_temperature,
                "threshold": (
                    self._heating_threshold
                    if failure_type == FAILURE_TYPE_HEATING
                    else self._cooling_threshold
                ),
                "detection_delay_min": self._delay_minutes,
                "is_enabled_by_template": self._is_template_enabled(),
                **diagnosis,
            },
        )

    def _empty_diagnosis(self) -> dict[str, Any]:
        return {
            "root_cause": "not_identified",
            "root_cause_entity_id": None,
            "root_cause_details": [],
        }

    def _diagnose(self, failure_type: str) -> dict[str, Any]:
        diagnosis = self._empty_diagnosis()
        mismatches = []
        for valve in self._thermostat.valve_diagnostics:
            if valve.should_be_active is None or valve.is_active is None:
                continue
            if valve.should_be_active == valve.is_active:
                continue
            kind = (
                "valve_stuck_closed" if valve.should_be_active else "valve_stuck_open"
            )
            mismatches.append(
                {
                    "entity_id": valve.entity_id,
                    "type": kind,
                    "requested": "open" if valve.should_be_active else "closed",
                    "actual": "closed" if valve.should_be_active else "open",
                }
            )
        if mismatches:
            preferred = (
                "valve_stuck_closed"
                if failure_type == FAILURE_TYPE_HEATING
                else "valve_stuck_open"
            )
            selected = next(
                (item for item in mismatches if item["type"] == preferred),
                mismatches[0],
            )
            diagnosis.update(
                root_cause=selected["type"],
                root_cause_entity_id=selected["entity_id"],
                root_cause_details=mismatches,
            )
        return diagnosis

    def _is_template_enabled(self) -> bool:
        if self._template is None:
            return True
        try:
            result = self._template.async_render()
            if isinstance(result, bool):
                return result
            if isinstance(result, str):
                return result.strip().lower() in {"true", "1", "yes", "on"}
            return bool(result)
        except TemplateError:
            _LOGGER.warning(
                "%s - activation template failed; detection remains enabled",
                self._thermostat,
            )
            return True

    def _reset(self, failure_type: str, state: str) -> None:
        """Abandon the tracking period of one failure type and reset its state."""
        if failure_type == FAILURE_TYPE_HEATING:
            self._heating_tracking.clear()
            self._heating_state = state
        else:
            self._cooling_tracking.clear()
            self._cooling_state = state

    def _reset_all(self, state: str) -> None:
        """Abandon both tracking periods and clear an active failure with an end event."""
        if self._heating_state == STATE_ON:
            self._set_state(
                FAILURE_TYPE_HEATING,
                STATE_OFF,
                self._thermostat.on_percent or 0.0,
                0.0,
                self._thermostat.current_temperature or 0.0,
            )
        if self._cooling_state == STATE_ON:
            self._set_state(
                FAILURE_TYPE_COOLING,
                STATE_OFF,
                self._thermostat.on_percent or 0.0,
                0.0,
                self._thermostat.current_temperature or 0.0,
            )
        self._reset(FAILURE_TYPE_HEATING, state)
        self._reset(FAILURE_TYPE_COOLING, state)

    def _tracking_info(self, failure_type: str) -> dict[str, Any]:
        """Return the tracking attributes of the requested failure type."""
        tracking = (
            self._heating_tracking
            if failure_type == FAILURE_TYPE_HEATING
            else self._cooling_tracking
        )
        if not tracking.is_tracking or tracking.started_at is None:
            return {
                "is_tracking": False,
                "initial_temperature": None,
                "current_temperature": None,
                "remaining_time_min": None,
                "elapsed_time_min": None,
            }

        elapsed_minutes = (
            self._thermostat.now - tracking.started_at
        ).total_seconds() / 60
        return {
            "is_tracking": True,
            "initial_temperature": tracking.baseline_temperature,
            "current_temperature": self._thermostat.current_temperature,
            "remaining_time_min": round(
                max(0, self._delay_minutes - elapsed_minutes), 1
            ),
            "elapsed_time_min": round(elapsed_minutes, 1),
        }

    def _publish_update(self) -> None:
        self._thermostat.update_custom_attributes()
        self._thermostat.async_write_ha_state()
        async_dispatcher_send(
            self._hass, SIGNAL_MANAGER_UPDATED, self._thermostat.unique_id
        )

    def add_custom_attributes(self, attributes: dict[str, Any]) -> None:
        """Add the historical public attribute structure to the climate entity."""
        attributes["is_heating_failure_detection_configured"] = self._configured
        if self._configured:
            diagnosis: dict[str, Any] = {}
            if self._heating_state == STATE_ON:
                diagnosis = self._diagnose(FAILURE_TYPE_HEATING)
            elif self._cooling_state == STATE_ON:
                diagnosis = self._diagnose(FAILURE_TYPE_COOLING)
            attributes[MANAGER_ATTRIBUTES_KEY] = {
                "heating_failure_state": self._heating_state,
                "cooling_failure_state": self._cooling_state,
                "heating_failure_threshold": self._heating_threshold,
                "cooling_failure_threshold": self._cooling_threshold,
                "detection_delay_min": self._delay_minutes,
                "temperature_change_tolerance": self._temperature_delta,
                "failure_detection_enable_template": (
                    self._template.template if self._template is not None else None
                ),
                "is_detection_enabled_by_template": self._is_template_enabled(),
                "heating_tracking": self._tracking_info(FAILURE_TYPE_HEATING),
                "cooling_tracking": self._tracking_info(FAILURE_TYPE_COOLING),
                "root_cause": diagnosis.get("root_cause"),
                "root_cause_entity_id": diagnosis.get("root_cause_entity_id"),
            }
