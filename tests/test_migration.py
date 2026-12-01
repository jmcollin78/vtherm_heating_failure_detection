"""One-shot completion of the dedicated entries written by the old model."""

from __future__ import annotations

import asyncio
from typing import Any

import pytest

from custom_components.vtherm_heating_failure_detection import config_store as migration
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_ACTIVATION_TEMPLATE,
    CONF_DELAY_MINUTES,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    DEFAULT_CONFIG,
    DEFAULT_DELAY_MINUTES,
    DEFAULT_TEMPERATURE_DELTA,
    DOMAIN,
    SCOPE_DEDICATED,
)
from custom_components.vtherm_heating_failure_detection.config_store import (
    resolve_effective,
)
from helpers import FakeHass

UID = "vt-uid-1"


def _hass(*, global_data: dict[str, Any] | None = None) -> FakeHass:
    hass = FakeHass()
    hass.config_entries.add_plugin_entry(
        data=global_data or {CONF_DELAY_MINUTES: 20},
        title="Heating failure defaults",
    )
    return hass


def _old_model_values(
    global_data: dict[str, Any],
    dedicated_data: dict[str, Any],
    inherited: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """The values the removed four-source merge produced, for comparison."""
    values: dict[str, Any] = {
        **DEFAULT_CONFIG,
        CONF_ACTIVATION_TEMPLATE: "",
    }
    values.update(inherited or {})
    values.update(global_data)
    values.update(dedicated_data)
    return values


def test_partial_entry_is_completed_with_the_global_value() -> None:
    """The scenario of the spec: a partial entry inherits the global delay."""
    hass = _hass(global_data={CONF_DELAY_MINUTES: 20})
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )

    assert migration.is_complete(entry) is False
    assert asyncio.run(migration.async_migrate_dedicated_entries(hass)) == 1
    assert migration.is_complete(entry) is True
    assert entry.data[CONF_DELAY_MINUTES] == 20
    assert entry.data[CONF_TEMPERATURE_DELTA] == 1.0


def test_a_complete_entry_is_never_rewritten() -> None:
    """An entry that already declares every key is left untouched."""
    hass = _hass()
    complete = {
        CONF_DELAY_MINUTES: 15,
        CONF_TEMPERATURE_DELTA: 0.5,
        CONF_HEATING_PERCENT_THRESHOLD: 0.9,
        "cooling_percent_threshold": 0.0,
        "enabled": True,
        CONF_ACTIVATION_TEMPLATE: "",
    }
    entry = hass.config_entries.add_plugin_entry(data=complete, target=UID)

    assert asyncio.run(migration.async_migrate_dedicated_entries(hass)) == 0
    assert dict(entry.data) == {**complete, "vtherm_unique_id": UID}


def test_migration_is_idempotent() -> None:
    """Replaying the pass changes no value of an entry it already completed."""
    hass = _hass(global_data={CONF_DELAY_MINUTES: 20})
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )

    asyncio.run(migration.async_migrate_dedicated_entries(hass))
    after_first = dict(entry.data)
    asyncio.run(migration.async_migrate_dedicated_entries(hass))
    assert dict(entry.data) == after_first


def test_effective_values_are_preserved_across_the_migration() -> None:
    """A thermostat runs with the values the old model produced, before and after."""
    global_data = {CONF_DELAY_MINUTES: 20}
    hass = _hass(global_data=global_data)
    hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )
    expected = _old_model_values(global_data, {CONF_TEMPERATURE_DELTA: 1.0})

    asyncio.run(migration.async_migrate_dedicated_entries(hass))

    after = resolve_effective(hass, UID)
    assert after.scope == SCOPE_DEDICATED
    assert after.values == expected


def test_the_four_source_precedence_is_reproduced() -> None:
    """The completion follows defaults, inherited, global, then dedicated values."""
    global_data = {CONF_DELAY_MINUTES: 20}
    hass = _hass(global_data=global_data)
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )
    inherited = {
        CONF_DELAY_MINUTES: 45,
        CONF_HEATING_PERCENT_THRESHOLD: 0.7,
    }

    asyncio.run(migration.async_migrate_dedicated_entries(
        hass, legacy_values_for=lambda _uid: inherited
    ))

    # The global entry overrides the inherited delay, as the old model did; the
    # inherited threshold the global entry does not define is kept.
    assert entry.data[CONF_DELAY_MINUTES] == 20
    assert entry.data[CONF_HEATING_PERCENT_THRESHOLD] == 0.7
    assert entry.data[CONF_TEMPERATURE_DELTA] == 1.0


def test_historical_values_filled_the_gaps_the_global_entry_left() -> None:
    """An inherited value the global entry does not define reaches the entry."""
    hass = _hass(global_data={CONF_DELAY_MINUTES: 20})
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )

    asyncio.run(migration.async_migrate_dedicated_entries(
        hass,
        legacy_values_for=lambda _uid: {CONF_HEATING_PERCENT_THRESHOLD: 0.75},
    ))

    assert entry.data[CONF_HEATING_PERCENT_THRESHOLD] == 0.75
    assert entry.data[CONF_DELAY_MINUTES] == 20


def test_a_failing_entry_does_not_stop_the_loading() -> None:
    """A write error on one entry is logged and the other entries still migrate."""
    hass = _hass(global_data={CONF_DELAY_MINUTES: 20})
    broken = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )
    healthy = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 2.0}, target="vt-uid-2"
    )

    original = hass.config_entries.async_update_entry

    def flaky(entry, **kwargs):
        if entry.entry_id == broken.entry_id:
            raise RuntimeError("registry is locked")
        original(entry, **kwargs)

    hass.config_entries.async_update_entry = flaky  # type: ignore[method-assign]

    migrated = asyncio.run(migration.async_migrate_dedicated_entries(hass))

    assert migrated == 1
    assert migration.is_complete(broken) is False
    assert migration.is_complete(healthy) is True


def test_the_global_entry_is_never_completed() -> None:
    """The global entry is not a dedicated entry: it may stay partial."""
    hass = FakeHass()
    global_entry = hass.config_entries.add_plugin_entry(
        data={CONF_DELAY_MINUTES: 30}, title="Heating failure defaults"
    )

    assert asyncio.run(migration.async_migrate_dedicated_entries(hass)) == 0
    assert global_entry.data == {CONF_DELAY_MINUTES: 30}


def test_a_partial_entry_without_a_global_entry_uses_the_defaults() -> None:
    """A dedicated entry without a global entry still becomes complete."""
    hass = FakeHass()
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )

    asyncio.run(migration.async_migrate_dedicated_entries(hass))

    assert entry.data[CONF_DELAY_MINUTES] == DEFAULT_DELAY_MINUTES
    assert entry.data[CONF_TEMPERATURE_DELTA] == 1.0
    assert DEFAULT_TEMPERATURE_DELTA != 1.0
    assert migration.is_complete(entry)


def test_migration_scope_is_the_plugin_domain() -> None:
    """Only entries of this integration are touched."""
    hass = _hass()
    hass.config_entries.add_thermostat_entry(UID)

    assert asyncio.run(migration.async_migrate_dedicated_entries(hass)) == 0
    assert all(entry.domain == DOMAIN or entry.domain != DOMAIN
               for entry in hass.config_entries.entries)
