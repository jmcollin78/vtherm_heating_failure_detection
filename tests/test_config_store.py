"""Resolution, provenance, validation and scope switching of the settings.

The tests build a minimal stand-in for the config-entry registry rather than
booting Home Assistant: the module under test only needs
``config_entries.async_entries``, ``async_add``, ``async_remove`` and
``async_update_entry``.
"""

from __future__ import annotations

import asyncio
from typing import Any

import pytest
from homeassistant.config_entries import ConfigEntry

from custom_components.vtherm_heating_failure_detection import config_store
from custom_components.vtherm_heating_failure_detection.config_store import (
    ConfigStoreError,
    resolve_effective,
    validate_values,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_DELAY_MINUTES,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    CONF_VTHERM_UNIQUE_ID,
    CONFIG_KEYS,
    DEFAULT_CONFIG,
    DOMAIN,
    ERR_INVALID_TYPE,
    ERR_NO_GLOBAL_ENTRY,
    ERR_OUT_OF_RANGE,
    ERR_UNKNOWN_FIELD,
    SCOPE_DEDICATED,
    SCOPE_GLOBAL,
)

UID = "vt-uid-1"
OTHER_UID = "vt-uid-2"


class _ConfigEntries:
    """The subset of the config-entry registry the store uses."""

    def __init__(self) -> None:
        self.entries: list[ConfigEntry] = []
        self.removed: list[str] = []

    def async_entries(self, domain: str | None = None) -> list[ConfigEntry]:
        if domain is None:
            return list(self.entries)
        return [entry for entry in self.entries if entry.domain == domain]

    async def async_add(self, entry: ConfigEntry) -> None:
        self.entries.append(entry)

    async def async_remove(self, entry_id: str) -> None:
        self.removed.append(entry_id)
        self.entries = [entry for entry in self.entries if entry.entry_id != entry_id]

    def async_update_entry(self, entry: ConfigEntry, **kwargs: Any) -> None:
        for key, value in kwargs.items():
            object.__setattr__(entry, key, value)


class FakeHass:
    """Minimal Home Assistant surface required by the store."""

    def __init__(self) -> None:
        self.config_entries = _ConfigEntries()


def _entry(
    hass: FakeHass,
    *,
    target: str | None,
    data: dict[str, Any],
    unique_id: str,
    title: str = "entry",
) -> ConfigEntry:
    """Add a config entry of this integration to the fake registry."""
    entry = ConfigEntry(
        domain=DOMAIN,
        data={**({CONF_VTHERM_UNIQUE_ID: target} if target else {}), **data},
        options={},
        title=title,
        unique_id=unique_id,
        source="user",
        minor_version=1,
        version=1,
        discovery_keys={},
        subentries_data=None,
    )
    hass.config_entries.entries.append(entry)
    return entry


@pytest.fixture(name="hass")
def hass_fixture() -> FakeHass:
    return FakeHass()


@pytest.fixture(name="global_entry")
def global_entry_fixture(hass: FakeHass) -> ConfigEntry:
    """The installation-wide defaults entry."""
    return _entry(
        hass,
        target=None,
        data={**DEFAULT_CONFIG, CONF_DELAY_MINUTES: 20},
        unique_id=DOMAIN,
        title="Heating failure defaults",
    )


# ---------------------------------------------------------------------------
# Resolution and provenance
# ---------------------------------------------------------------------------


def test_defaults_when_no_entry_exists(hass: FakeHass) -> None:
    """Without any entry the effective values are the schema defaults."""
    effective = resolve_effective(hass, UID)
    assert effective.values == DEFAULT_CONFIG
    assert effective.scope == SCOPE_GLOBAL
    assert effective.entry_id is None
    assert effective.has_entry is False


def test_activation_template_stays_absent_by_default(hass: FakeHass) -> None:
    """An absent template means 'no restriction', so it is not filled in."""
    assert "activation_template" not in resolve_effective(hass, UID).values


def test_global_entry_is_the_source_for_an_uncovered_thermostat(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """A thermostat without a dedicated entry reports the global provenance."""
    effective = resolve_effective(hass, UID)
    assert effective.values[CONF_DELAY_MINUTES] == 20
    assert effective.scope == SCOPE_GLOBAL
    assert effective.entry_id == global_entry.entry_id


def test_dedicated_entry_wins_outright(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """A dedicated entry replaces the global one, it does not complete it."""
    dedicated = _entry(
        hass,
        target=UID,
        data={CONF_DELAY_MINUTES: 15, CONF_TEMPERATURE_DELTA: 1.0},
        unique_id=f"{DOMAIN}-{UID}",
    )
    effective = resolve_effective(hass, UID)
    assert effective.values[CONF_DELAY_MINUTES] == 15
    assert effective.values[CONF_TEMPERATURE_DELTA] == 1.0
    assert effective.scope == SCOPE_DEDICATED
    assert effective.entry_id == dedicated.entry_id


def test_dedicated_entry_does_not_leak_to_another_thermostat(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """The dedicated entry of one thermostat never applies to another."""
    _entry(
        hass,
        target=UID,
        data={CONF_DELAY_MINUTES: 5},
        unique_id=f"{DOMAIN}-{UID}",
    )
    effective = resolve_effective(hass, OTHER_UID)
    assert effective.values[CONF_DELAY_MINUTES] == 20
    assert effective.scope == SCOPE_GLOBAL


def test_global_entry_is_never_confused_with_a_dedicated_one(hass: FakeHass) -> None:
    """The global entry is the one whose unique id is the domain."""
    global_entry = _entry(hass, target=None, data={}, unique_id=DOMAIN)
    assert config_store.get_global_entry(hass) is global_entry
    assert config_store.get_dedicated_entry(hass, UID) is None


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------


def test_valid_batch_returns_no_error() -> None:
    """A batch inside the documented bounds is accepted."""
    assert (
        validate_values(
            {
                CONF_HEATING_PERCENT_THRESHOLD: 0.95,
                CONF_TEMPERATURE_DELTA: 0.5,
                CONF_DELAY_MINUTES: 15,
                "enabled": True,
            }
        )
        == {}
    )


def test_two_faulty_fields_are_both_reported() -> None:
    """The card shows the refusal at each faulty field, so both are named."""
    errors = validate_values(
        {
            CONF_HEATING_PERCENT_THRESHOLD: 1.5,
            CONF_TEMPERATURE_DELTA: 9.0,
        }
    )
    assert errors == {
        CONF_HEATING_PERCENT_THRESHOLD: ERR_OUT_OF_RANGE,
        CONF_TEMPERATURE_DELTA: ERR_OUT_OF_RANGE,
    }


def test_unknown_key_is_refused() -> None:
    """A key that is not a setting of the plugin is refused."""
    assert validate_values({"not_a_setting": 1}) == {"not_a_setting": ERR_UNKNOWN_FIELD}


def test_boolean_sent_to_a_numeric_field_is_refused() -> None:
    """A boolean is not a number, even though Python makes it an int."""
    assert validate_values({CONF_TEMPERATURE_DELTA: True}) == {
        CONF_TEMPERATURE_DELTA: ERR_INVALID_TYPE
    }


def test_number_sent_to_the_enabled_field_is_refused() -> None:
    """The enable switch accepts a boolean only."""
    assert validate_values({"enabled": 1}) == {"enabled": ERR_INVALID_TYPE}


def test_bounds_are_inclusive() -> None:
    """Both bounds of a numeric field are accepted."""
    assert validate_values({CONF_TEMPERATURE_DELTA: 0.0}) == {}
    assert validate_values({CONF_TEMPERATURE_DELTA: 5.0}) == {}


def test_delay_outside_its_bounds_is_refused() -> None:
    """The delay is bounded between one minute and one day."""
    assert validate_values({CONF_DELAY_MINUTES: 0}) == {
        CONF_DELAY_MINUTES: ERR_OUT_OF_RANGE
    }
    assert validate_values({CONF_DELAY_MINUTES: 2000}) == {
        CONF_DELAY_MINUTES: ERR_OUT_OF_RANGE
    }


# ---------------------------------------------------------------------------
# Scope switching
# ---------------------------------------------------------------------------


def test_creating_a_dedicated_entry_seeds_the_effective_values(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """Personalising a thermostat must not change its values."""
    before = resolve_effective(hass, UID).values
    created = asyncio.run(
        config_store.async_create_dedicated_entry(hass, UID, "Living room")
    )
    after = resolve_effective(hass, UID)
    assert after.scope == SCOPE_DEDICATED
    assert after.entry_id == created.entry_id
    assert after.values == before
    for key in DEFAULT_CONFIG:
        assert key in created.data


def test_creating_a_dedicated_entry_twice_keeps_a_single_entry(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """An existing dedicated entry is returned instead of a duplicate."""
    first = asyncio.run(
        config_store.async_create_dedicated_entry(hass, UID, "Living room")
    )
    second = asyncio.run(
        config_store.async_create_dedicated_entry(hass, UID, "Living room")
    )
    assert first.entry_id == second.entry_id
    assert (
        len(
            [
                entry
                for entry in hass.config_entries.entries
                if config_store.get_dedicated_entry(hass, UID) is entry
            ]
        )
        == 1
    )


def test_creating_a_dedicated_entry_without_global_entry_fails(hass: FakeHass) -> None:
    """Without a global entry there is nothing to personalise."""
    with pytest.raises(ConfigStoreError) as raised:
        asyncio.run(config_store.async_create_dedicated_entry(hass, UID, "Living room"))
    assert raised.value.code == ERR_NO_GLOBAL_ENTRY
    assert hass.config_entries.entries == []


def test_removing_a_dedicated_entry_restores_the_global_scope(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """Removing the personalisation brings the thermostat back to global."""
    asyncio.run(config_store.async_create_dedicated_entry(hass, UID, "Living room"))
    assert asyncio.run(config_store.async_remove_dedicated_entry(hass, UID)) is True
    effective = resolve_effective(hass, UID)
    assert effective.scope == SCOPE_GLOBAL
    assert effective.values[CONF_DELAY_MINUTES] == 20


def test_removing_a_missing_dedicated_entry_is_a_no_op(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """A thermostat without a dedicated entry has nothing to remove."""
    assert asyncio.run(config_store.async_remove_dedicated_entry(hass, UID)) is False


def test_applying_values_writes_data_and_clears_options(
    hass: FakeHass, global_entry: ConfigEntry
) -> None:
    """The write lands in data, so a stale options mapping cannot hide it."""
    global_entry_ = global_entry
    hass.config_entries.async_update_entry(
        global_entry_, options={CONF_DELAY_MINUTES: 99}
    )
    config_store.apply_values(hass, global_entry_, {CONF_DELAY_MINUTES: 30})
    assert global_entry_.options == {}
    assert global_entry_.data[CONF_DELAY_MINUTES] == 30
    assert resolve_effective(hass, UID).values[CONF_DELAY_MINUTES] == 30


def test_build_entry_data_drops_keys_outside_the_field_table() -> None:
    """A stray key read from an older entry is not carried into a new one."""
    data = config_store.build_entry_data({**DEFAULT_CONFIG, "stray": 1}, UID)
    assert "stray" not in data
    assert data[CONF_VTHERM_UNIQUE_ID] == UID


def test_build_entry_data_omits_the_target_for_the_global_entry() -> None:
    """The global entry carries no target unique id."""
    data = config_store.build_entry_data(DEFAULT_CONFIG, None)
    assert CONF_VTHERM_UNIQUE_ID not in data


# ---------------------------------------------------------------------------
# Global entry
# ---------------------------------------------------------------------------


def test_the_first_load_creates_the_global_entry(hass: FakeHass) -> None:
    """Without a global entry the plugin creates it, so coverage is never lost."""
    entry = asyncio.run(config_store.ensure_global_entry(hass))
    assert entry.unique_id == DOMAIN
    assert entry.title == "Heating failure defaults"
    assert CONF_VTHERM_UNIQUE_ID not in entry.data
    assert resolve_effective(hass, UID).entry_id == entry.entry_id


def test_a_second_load_creates_no_duplicate(hass: FakeHass) -> None:
    """An existing global entry is returned as is, never duplicated."""
    first = asyncio.run(config_store.ensure_global_entry(hass))
    hass.config_entries.async_update_entry(first, data={CONF_DELAY_MINUTES: 45})
    second = asyncio.run(config_store.ensure_global_entry(hass))
    assert second is first
    assert len(hass.config_entries.entries) == 1
    assert resolve_effective(hass, UID).values[CONF_DELAY_MINUTES] == 45


def test_the_created_global_entry_is_complete(hass: FakeHass) -> None:
    """The entry created on first load declares every key of the field table."""
    entry = asyncio.run(config_store.ensure_global_entry(hass))
    assert set(entry.data) == set(CONFIG_KEYS)
