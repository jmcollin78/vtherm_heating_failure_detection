"""The three WebSocket commands the dashboard cards call.

The commands are exercised through their registration and their answer, with a
connection that records what the card would receive. Home Assistant's WebSocket
machinery is not booted: what is under test is the payload, the refusals, and the
fact that a refused batch writes nothing.
"""

from __future__ import annotations

import asyncio
from typing import Any

import pytest
from homeassistant.exceptions import Unauthorized

from custom_components.vtherm_heating_failure_detection import (
    config_store,
    websocket_api,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_ACTIVATION_TEMPLATE,
    CONF_DELAY_MINUTES,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    CONFIG_FIELDS,
    DOMAIN,
    ERR_NO_CONFIG_ENTRY,
    ERR_NO_GLOBAL_ENTRY,
    ERR_OUT_OF_RANGE,
    ERR_UNKNOWN_FIELD,
    SCOPE_DEDICATED,
    SCOPE_GLOBAL,
    WS_GET_CONFIG,
    WS_SAVE_CONFIG,
    WS_SET_SCOPE,
)
from helpers import FakeEntityRegistry, FakeHass, call_command

UID = "vt-uid-1"
OTHER_UID = "vt-uid-2"

ATTR = websocket_api.ATTR_THERMOSTAT


class FakeUser:
    """The administrator flag the ``require_admin`` decorator reads."""

    def __init__(self, *, is_admin: bool) -> None:
        self.is_admin = is_admin


class FakeConnection:
    """The subset of a WebSocket connection the commands use."""

    def __init__(self) -> None:
        self.results: list[tuple[int, Any]] = []
        self.errors: list[tuple[int, str, str]] = []
        self.user = FakeUser(is_admin=True)

    def send_result(self, msg_id: int, result: Any) -> None:
        self.results.append((msg_id, result))

    def send_error(self, msg_id: int, code: str, message: str) -> None:
        self.errors.append((msg_id, code, message))

    def async_handle_exception(self, msg: dict[str, Any], err: Exception) -> None:
        self.errors.append((msg["id"], type(err).__name__, str(err)))

    @property
    def result(self) -> Any:
        return self.results[-1][1]

    @property
    def error_code(self) -> str:
        return self.errors[-1][1]


@pytest.fixture(name="hass")
def hass_fixture() -> FakeHass:
    return FakeHass()


@pytest.fixture(name="connection")
def connection_fixture() -> FakeConnection:
    return FakeConnection()


def _global_entry(hass: FakeHass) -> Any:
    return hass.config_entries.add_plugin_entry(
        data={
            CONF_DELAY_MINUTES: 20,
            CONF_HEATING_PERCENT_THRESHOLD: 0.8,
        },
        title="Heating failure defaults",
    )


def _dedicated_entry(hass: FakeHass, target: str = UID) -> Any:
    return hass.config_entries.add_plugin_entry(
        data={
            CONF_DELAY_MINUTES: 5,
            CONF_HEATING_PERCENT_THRESHOLD: 0.5,
            CONF_TEMPERATURE_DELTA: 1.0,
        },
        target=target,
    )


def _read(hass: FakeHass, connection: FakeConnection, thermostat: str | None) -> None:
    websocket_api.ws_get_config(hass, connection, {"id": 1, ATTR: thermostat})


def _save(
    hass: FakeHass,
    connection: FakeConnection,
    values: dict[str, Any],
    thermostat: str | None = None,
) -> None:
    asyncio.run(
        call_command(
            hass,
            websocket_api.ws_save_config,
            {"id": 1, ATTR: thermostat, "values": values},
            connection,
        )
    )


def _switch(hass: FakeHass, connection: FakeConnection, scope: str) -> None:
    asyncio.run(
        call_command(
            hass,
            websocket_api.ws_set_scope,
            {"id": 1, ATTR: UID, "scope": scope},
            connection,
        )
    )


# ---------------------------------------------------------------------------
# Registration and access
# ---------------------------------------------------------------------------


def test_the_three_commands_are_registered(
    hass: FakeHass, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The dashboard calls exactly these three command names."""
    registered: list[str] = []

    def fake_register(hass_: Any, command: Any) -> None:
        del hass_
        registered.append(command._ws_command)  # noqa: SLF001

    monkeypatch.setattr(
        websocket_api.websocket_api, "async_register_command", fake_register
    )

    websocket_api.async_register_commands(hass)

    assert sorted(registered) == sorted([WS_GET_CONFIG, WS_SAVE_CONFIG, WS_SET_SCOPE])


def test_registering_twice_keeps_one_handler_per_command(hass: FakeHass) -> None:
    """A reloaded entry registers the commands again, replacing the handlers.

    The registry of the WebSocket API holds one handler per command name, so a
    second registration leaves a single handler per command rather than a
    duplicate that would double the answer.
    """
    websocket_api.async_register_commands(hass)
    websocket_api.async_register_commands(hass)

    handlers = hass.data[websocket_api.websocket_api.const.DOMAIN]
    for command in (WS_GET_CONFIG, WS_SAVE_CONFIG, WS_SET_SCOPE):
        assert command in handlers
    assert len(handlers) == 3


def test_the_commands_are_reserved_to_administrators(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """A non-administrator caller is refused before the command runs."""
    _global_entry(hass)
    connection.user = FakeUser(is_admin=False)

    with pytest.raises(Unauthorized):
        _read(hass, connection, None)
    assert connection.results == []


def test_unloading_removes_the_commands(
    hass: FakeHass, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A reloaded integration registers the commands afresh."""
    handlers: dict[str, Any] = {WS_GET_CONFIG: object(), WS_SAVE_CONFIG: object()}
    monkeypatch.setitem(hass.data, websocket_api.websocket_api.const.DOMAIN, handlers)

    websocket_api.async_unregister_commands(hass)

    assert handlers == {}


# ---------------------------------------------------------------------------
# Reading
# ---------------------------------------------------------------------------


def test_the_read_payload_describes_every_field(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The card draws its fields from the payload, not from a copy of the table."""
    _global_entry(hass)

    _read(hass, connection, None)

    payload = connection.result
    assert [field["key"] for field in payload["fields"]] == [
        field.key for field in CONFIG_FIELDS
    ]
    threshold = next(
        field
        for field in payload["fields"]
        if field["key"] == CONF_HEATING_PERCENT_THRESHOLD
    )
    assert (threshold["min"], threshold["max"], threshold["step"]) == (0.0, 1.0, 0.01)
    delay = next(
        field for field in payload["fields"] if field["key"] == CONF_DELAY_MINUTES
    )
    assert delay["unit"] == "min"


def test_the_read_payload_carries_the_template_placeholder(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The card shows an example in the empty template box.

    The placeholder travels with the field description, like the bounds: the
    card draws its hint from the integration rather than from a copy that a
    newer bundle may not have.
    """
    _global_entry(hass)

    _read(hass, connection, None)

    template = next(
        field
        for field in connection.result["fields"]
        if field["key"] == CONF_ACTIVATION_TEMPLATE
    )
    assert template["kind"] == "template"
    assert template["placeholder"] == "{{ True }}"


def test_the_read_payload_is_always_complete(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """A partial entry still yields a complete set of values."""
    _global_entry(hass)

    _read(hass, connection, UID)

    assert set(connection.result["values"]) >= {
        field.key for field in CONFIG_FIELDS if field.key != "activation_template"
    }


def test_reading_a_personalised_thermostat_reports_the_dedicated_scope(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The provenance tells the card which action to offer."""
    _global_entry(hass)
    entry = _dedicated_entry(hass)

    _read(hass, connection, UID)

    assert connection.result["scope"] == SCOPE_DEDICATED
    assert connection.result["entry_id"] == entry.entry_id
    assert connection.result["values"][CONF_DELAY_MINUTES] == 5


def test_reading_an_uncovered_thermostat_reports_the_global_scope(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """A thermostat without a dedicated entry reads the global values."""
    _global_entry(hass)

    _read(hass, connection, OTHER_UID)

    assert connection.result["scope"] == SCOPE_GLOBAL
    assert connection.result["values"][CONF_DELAY_MINUTES] == 20


def test_reading_without_any_entry_returns_the_schema_defaults(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """An installation without a global entry still gets a complete answer."""
    _read(hass, connection, None)

    assert connection.result["scope"] == SCOPE_GLOBAL
    assert connection.result["entry_id"] is None


# ---------------------------------------------------------------------------
# Saving
# ---------------------------------------------------------------------------


def test_a_valid_batch_is_written_and_read_back(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The answer carries the values read after the write."""
    _global_entry(hass)
    entry = _dedicated_entry(hass)

    _save(hass, connection, {CONF_DELAY_MINUTES: 12}, UID)

    assert connection.result["saved"] is True
    assert connection.result["errors"] == {}
    assert connection.result["values"][CONF_DELAY_MINUTES] == 12
    assert entry.data[CONF_DELAY_MINUTES] == 12


def test_a_refused_batch_writes_nothing(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """One faulty value cancels the whole batch."""
    _global_entry(hass)
    entry = _dedicated_entry(hass)
    before = dict(entry.data)

    _save(
        hass,
        connection,
        {CONF_DELAY_MINUTES: 12, CONF_TEMPERATURE_DELTA: 99.0},
        UID,
    )

    assert connection.result["saved"] is False
    assert connection.result["errors"] == {CONF_TEMPERATURE_DELTA: ERR_OUT_OF_RANGE}
    assert dict(entry.data) == before


def test_every_faulty_field_is_reported(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """A card places an error at the field it belongs to, so each is named."""
    _global_entry(hass)

    _save(hass, connection, {CONF_DELAY_MINUTES: 0, "unknown": 1})

    assert set(connection.result["errors"]) == {CONF_DELAY_MINUTES, "unknown"}
    assert connection.result["errors"]["unknown"] == ERR_UNKNOWN_FIELD


def test_saving_without_any_entry_is_refused(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """Nothing owns the values, so there is nothing to write into."""
    _save(hass, connection, {CONF_DELAY_MINUTES: 12})

    assert connection.error_code == ERR_NO_CONFIG_ENTRY


def test_saving_the_global_values_writes_the_global_entry(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """Without a thermostat, the global entry is the target."""
    entry = _global_entry(hass)

    _save(hass, connection, {CONF_DELAY_MINUTES: 33})

    assert connection.result["saved"] is True
    assert entry.data[CONF_DELAY_MINUTES] == 33


# ---------------------------------------------------------------------------
# Switching scope
# ---------------------------------------------------------------------------


def test_switching_to_dedicated_seeds_the_current_values(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """Personalising changes no value until one is edited."""
    _global_entry(hass)

    _switch(hass, connection, SCOPE_DEDICATED)

    assert connection.result["scope"] == SCOPE_DEDICATED
    assert connection.result["values"][CONF_DELAY_MINUTES] == 20
    assert connection.result["values"][CONF_HEATING_PERCENT_THRESHOLD] == 0.8


def test_switching_to_dedicated_twice_creates_no_duplicate(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The existing entry is kept rather than doubled."""
    _global_entry(hass)

    _switch(hass, connection, SCOPE_DEDICATED)
    _switch(hass, connection, SCOPE_DEDICATED)

    dedicated = [
        entry
        for entry in hass.config_entries.async_entries(DOMAIN)
        if config_store.is_global_entry(entry) is False
    ]
    assert len(dedicated) == 1


def test_switching_back_to_global_removes_the_dedicated_entry(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """The thermostat falls back to the global values."""
    _global_entry(hass)
    _dedicated_entry(hass)

    _switch(hass, connection, SCOPE_GLOBAL)

    assert connection.result["scope"] == SCOPE_GLOBAL
    assert connection.result["values"][CONF_DELAY_MINUTES] == 20


def test_switching_to_dedicated_without_a_global_entry_is_refused(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """There is nothing to personalise, so the command carries the code."""
    _switch(hass, connection, SCOPE_DEDICATED)

    assert connection.error_code == ERR_NO_GLOBAL_ENTRY


def test_a_switch_reloads_only_the_named_thermostat(
    hass: FakeHass, connection: FakeConnection
) -> None:
    """A change of one thermostat does not restart the whole installation."""
    _global_entry(hass)
    mine = hass.config_entries.add_thermostat_entry(UID)
    other = hass.config_entries.add_thermostat_entry(OTHER_UID)

    _switch(hass, connection, SCOPE_DEDICATED)

    assert hass.config_entries.reloaded == [mine.entry_id]
    assert other.entry_id not in hass.config_entries.reloaded


@pytest.fixture(name="entity_registry", autouse=True)
def entity_registry_fixture(
    hass: FakeHass, monkeypatch: pytest.MonkeyPatch
) -> FakeEntityRegistry:
    """Answer the configuration store's registry lookups from the fake ``hass``.

    A global save reloads the thermostats it covers, which means enumerating them
    from the entity registry. Home Assistant's real registry is backed by a
    storage file, which a unit test has no reason to have, so the lookup is
    redirected while the code path stays the one production takes.
    """
    registry = hass.entity_registry
    monkeypatch.setattr(config_store.er, "async_get", lambda _hass: registry)
    return registry
