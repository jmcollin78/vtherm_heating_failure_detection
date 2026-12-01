"""The published attribute shape must not change with the new resolution."""

from __future__ import annotations

from datetime import datetime

from homeassistant.const import STATE_OFF, STATE_UNAVAILABLE

from custom_components.vtherm_heating_failure_detection.const import (
    CONF_ACTIVATION_TEMPLATE,
    MANAGER_ATTRIBUTES_KEY,
)
from custom_components.vtherm_heating_failure_detection.manager import (
    HeatingFailureManager,
)
from custom_components.vtherm_heating_failure_detection.models import public_config


class _FakeConfigEntries:
    """Only what ``resolve_effective`` needs from the entry registry."""

    def async_entries(self, domain: str | None = None) -> list:
        return []


class FakeHass:
    """Minimal Home Assistant runtime required by the manager."""

    def __init__(self) -> None:
        self.data: dict = {}
        self.config_entries = _FakeConfigEntries()

    def verify_event_loop_thread(self, method: str) -> None:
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

    def send_event(self, event_type, payload) -> None:
        pass

    def update_custom_attributes(self) -> None:
        pass

    def async_write_ha_state(self) -> None:
        pass


def test_published_attributes_keep_their_names() -> None:
    """The attribute names of the climate entity are unchanged."""
    manager = HeatingFailureManager(FakeThermostat(), FakeHass())
    manager._configured = True

    attributes: dict = {}
    manager.add_custom_attributes(attributes)

    assert attributes["is_heating_failure_detection_configured"] is True
    published = attributes[MANAGER_ATTRIBUTES_KEY]
    assert set(published) == {
        "heating_failure_state",
        "cooling_failure_state",
        "heating_failure_threshold",
        "cooling_failure_threshold",
        "detection_delay_min",
        "temperature_change_tolerance",
        "failure_detection_enable_template",
        "is_detection_enabled_by_template",
        "heating_tracking",
        "cooling_tracking",
        "root_cause",
        "root_cause_entity_id",
    }
    assert published["heating_failure_state"] == STATE_UNAVAILABLE
    assert published["cooling_failure_state"] == STATE_UNAVAILABLE


def test_published_attributes_are_not_added_when_unconfigured() -> None:
    """An unconfigured manager publishes only the configured flag."""
    manager = HeatingFailureManager(FakeThermostat(), FakeHass())

    attributes: dict = {}
    manager.add_custom_attributes(attributes)

    assert attributes == {"is_heating_failure_detection_configured": False}


def test_public_config_withholds_the_activation_template() -> None:
    """The template is a Jinja string a card cannot render: it is omitted."""
    source = {
        "enabled": True,
        "heating_percent_threshold": 0.9,
        "temperature_delta": 0.5,
        "delay_minutes": 15,
        CONF_ACTIVATION_TEMPLATE: "{{ is_state('input_boolean.x', 'on') }}",
    }
    published = public_config(source)
    assert CONF_ACTIVATION_TEMPLATE not in published
    assert published == {
        "enabled": True,
        "heating_percent_threshold": 0.9,
        "temperature_delta": 0.5,
        "delay_minutes": 15,
    }
