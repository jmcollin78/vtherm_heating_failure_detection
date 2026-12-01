"""Unit tests for the heating failure detection algorithm."""

from __future__ import annotations

import asyncio
import json
from datetime import datetime, timedelta
from pathlib import Path

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNKNOWN

from custom_components.vtherm_heating_failure_detection.const import (
    CONF_DELAY_MINUTES,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    DEFAULT_COOLING_PERCENT_THRESHOLD,
    DEFAULT_DELAY_MINUTES,
    DEFAULT_HEATING_PERCENT_THRESHOLD,
    DEFAULT_TEMPERATURE_DELTA,
    DOMAIN,
)
from custom_components.vtherm_heating_failure_detection.manager import (
    HeatingFailureManager,
)

TRANSLATIONS_DIR = (
    Path(__file__).resolve().parents[1]
    / "custom_components"
    / "vtherm_heating_failure_detection"
    / "translations"
)


class FakeHass:
    """Minimal Home Assistant runtime required by the manager."""

    def __init__(self) -> None:
        self.data = {
            DOMAIN: {
                "entries": {
                    "global": {
                        CONF_HEATING_PERCENT_THRESHOLD: 0.8,
                        CONF_DELAY_MINUTES: 30,
                        CONF_TEMPERATURE_DELTA: 0.1,
                    }
                }
            }
        }

    def verify_event_loop_thread(self, method: str) -> None:
        """Match the dispatcher guard provided by Home Assistant."""
        del method


class FakeThermostat:
    """Public VTherm runtime surface used by the manager."""

    unique_id = "living-room"
    target_temperature = 20.0
    has_prop = True
    requested_hvac_mode = "heat"
    vtherm_hvac_mode = "heat"
    valve_diagnostics = ()

    def __init__(self) -> None:
        self.now = datetime(2026, 1, 1, 12, 0)
        self.current_temperature = 19.0
        self.on_percent = 0.9
        self.events = []

    def send_event(self, event_type, payload) -> None:
        self.events.append((event_type, payload))

    def update_custom_attributes(self) -> None:
        pass

    def async_write_ha_state(self) -> None:
        pass


def test_detects_and_clears_heating_failure() -> None:
    """High output with insufficient rise starts then clears the failure."""
    asyncio.run(_detects_and_clears_heating_failure())


async def _detects_and_clears_heating_failure() -> None:
    """Run the asynchronous manager flow without pytest-asyncio fixtures."""
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    assert await manager.refresh_state() is False
    thermostat.now += timedelta(minutes=30)
    thermostat.current_temperature = 19.05

    assert await manager.refresh_state() is True
    assert manager.is_heating_failure_detected
    assert thermostat.events[-1][1]["type"] == "heating_failure_start"
    assert thermostat.events[-1][1]["failure_type"] == "heating"

    thermostat.now += timedelta(minutes=1)
    thermostat.on_percent = 0.5
    assert await manager.refresh_state() is False
    assert manager._heating_state == STATE_OFF
    assert thermostat.events[-1][1]["type"] == "heating_failure_end"


def test_disabled_hvac_resets_detection() -> None:
    """Turning HVAC off clears tracking and leaves no active failure."""
    asyncio.run(_disabled_hvac_resets_detection())


async def _disabled_hvac_resets_detection() -> None:
    """Run the asynchronous manager flow without pytest-asyncio fixtures."""
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})
    thermostat.requested_hvac_mode = "off"

    assert await manager.refresh_state() is False
    assert manager._heating_state == STATE_OFF
    assert manager._cooling_state == STATE_OFF


def test_cooling_failure_detected_in_cool_mode() -> None:
    """A temperature rise with zero demand in cool mode is a cooling failure."""
    asyncio.run(_cooling_failure_detected_in_cool_mode())


async def _cooling_failure_detected_in_cool_mode() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    thermostat.vtherm_hvac_mode = "cool"
    thermostat.requested_hvac_mode = "cool"
    thermostat.on_percent = 0.0
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    assert await manager.refresh_state() is False
    thermostat.now += timedelta(minutes=30)
    thermostat.current_temperature = 21.0

    assert await manager.refresh_state() is True
    assert manager.is_cooling_failure_detected
    assert not manager.is_heating_failure_detected
    assert thermostat.events[-1][1]["type"] == "cooling_failure_start"
    assert thermostat.events[-1][1]["failure_type"] == "cooling"


def test_cool_mode_with_stable_temperature() -> None:
    """Zero demand with a stable temperature is normal in cool mode."""
    asyncio.run(_cool_mode_with_stable_temperature())


async def _cool_mode_with_stable_temperature() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    thermostat.vtherm_hvac_mode = "cool"
    thermostat.requested_hvac_mode = "cool"
    thermostat.on_percent = 0.0
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    assert await manager.refresh_state() is False
    thermostat.now += timedelta(minutes=30)
    thermostat.current_temperature = 19.05

    assert await manager.refresh_state() is False
    assert not manager.is_failure_detected
    assert thermostat.events == []


def test_unsupported_hvac_mode_starts_no_tracking() -> None:
    """Modes outside heat and cool never start a tracking period."""
    for mode in ("dry", "fan_only", "auto", "off"):
        hass = FakeHass()
        thermostat = FakeThermostat()
        thermostat.vtherm_hvac_mode = mode
        thermostat.requested_hvac_mode = "heat"
        manager = HeatingFailureManager(thermostat, hass)
        manager.post_init({})

        asyncio.run(manager.refresh_state())
        thermostat.now += timedelta(minutes=30)
        asyncio.run(manager.refresh_state())

        assert manager._heating_tracking.is_tracking is False
        assert manager._cooling_tracking.is_tracking is False
        assert not manager.is_failure_detected


def test_tracking_restarts_after_sufficient_progression() -> None:
    """A sufficient rise ends the period and requires a full new delay."""
    asyncio.run(_tracking_restarts_after_sufficient_progression())


async def _tracking_restarts_after_sufficient_progression() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    assert await manager.refresh_state() is False
    thermostat.now += timedelta(minutes=30)
    thermostat.current_temperature = 20.0

    assert await manager.refresh_state() is False
    assert manager._heating_tracking.is_tracking
    assert manager._heating_tracking.baseline_temperature == 20.0

    thermostat.now += timedelta(minutes=29)
    assert await manager.refresh_state() is False
    assert not manager.is_failure_detected

    thermostat.now += timedelta(minutes=1)
    thermostat.current_temperature = 20.05
    assert await manager.refresh_state() is True
    assert manager.is_heating_failure_detected
    assert thermostat.events[-1][1]["type"] == "heating_failure_start"


def test_unavailable_measurements_change_no_state() -> None:
    """A missing temperature or power leaves the states untouched."""
    asyncio.run(_unavailable_measurements_change_no_state())


async def _unavailable_measurements_change_no_state() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})
    assert manager._heating_state == STATE_UNKNOWN

    thermostat.current_temperature = None
    assert await manager.refresh_state() is False
    assert manager._heating_state == STATE_UNKNOWN
    assert thermostat.events == []

    thermostat.current_temperature = 19.0
    thermostat.on_percent = None
    assert await manager.refresh_state() is False
    assert manager._heating_state == STATE_UNKNOWN
    assert thermostat.events == []


def test_both_failures_keep_independent_baselines() -> None:
    """Heating and cooling trackings never overwrite one another."""
    asyncio.run(_both_failures_keep_independent_baselines())


async def _both_failures_keep_independent_baselines() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    thermostat.current_temperature = 19.0
    thermostat.on_percent = 0.9
    await manager.refresh_state()
    heating_baseline = manager._heating_tracking.baseline_temperature

    thermostat.on_percent = 0.0
    thermostat.current_temperature = 18.0
    await manager.refresh_state()

    assert manager._heating_tracking.is_tracking is False
    assert manager._cooling_tracking.is_tracking is True
    assert manager._cooling_tracking.baseline_temperature == 18.0
    assert heating_baseline == 19.0


def test_shutdown_clears_both_failures_with_two_end_events() -> None:
    """Turning the thermostat off ends every active failure."""
    asyncio.run(_shutdown_clears_both_failures_with_two_end_events())


async def _shutdown_clears_both_failures_with_two_end_events() -> None:
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)
    manager.post_init({})

    manager._heating_state = STATE_ON
    manager._cooling_state = STATE_ON
    manager._heating_tracking.start(thermostat.now, 19.0)
    manager._cooling_tracking.start(thermostat.now, 19.0)
    thermostat.requested_hvac_mode = "off"

    assert await manager.refresh_state() is False
    assert manager._heating_state == STATE_OFF
    assert manager._cooling_state == STATE_OFF
    assert manager._heating_tracking.is_tracking is False
    assert manager._cooling_tracking.is_tracking is False
    end_events = [payload["type"] for _, payload in thermostat.events]
    assert end_events.count("heating_failure_end") == 1
    assert end_events.count("cooling_failure_end") == 1


def test_unconfigured_instance_uses_module_defaults() -> None:
    """A fresh manager exposes the constants from const.py before post_init."""
    hass = FakeHass()
    thermostat = FakeThermostat()
    manager = HeatingFailureManager(thermostat, hass)

    assert manager._heating_threshold == DEFAULT_HEATING_PERCENT_THRESHOLD
    assert manager._cooling_threshold == DEFAULT_COOLING_PERCENT_THRESHOLD
    assert manager._delay_minutes == DEFAULT_DELAY_MINUTES
    assert manager._temperature_delta == DEFAULT_TEMPERATURE_DELTA
    assert DEFAULT_HEATING_PERCENT_THRESHOLD == 0.9
    assert DEFAULT_COOLING_PERCENT_THRESHOLD == 0.0
    assert DEFAULT_DELAY_MINUTES == 15
    assert DEFAULT_TEMPERATURE_DELTA == 0.5


def test_translation_catalogues_match_english_keys() -> None:
    """Every catalogue carries exactly the keys of en.json."""
    reference = _flatten_keys(json.loads((TRANSLATIONS_DIR / "en.json").read_text()))
    for path in sorted(TRANSLATIONS_DIR.glob("*.json")):
        catalogue = _flatten_keys(json.loads(path.read_text()))
        assert catalogue == reference, f"{path.name} diverges from en.json"


def _flatten_keys(node: object, prefix: str = "") -> set[str]:
    keys: set[str] = set()
    if isinstance(node, dict):
        for key, value in node.items():
            keys.add(f"{prefix}{key}" if not prefix else f"{prefix}.{key}")
            keys |= _flatten_keys(value, f"{prefix}.{key}" if prefix else key)
    return keys
