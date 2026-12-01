"""Ordering of the setup steps and tolerance to a failing migration.

``async_setup_entry`` creates the global entry, completes the dedicated entries
of the previous model, and only then registers the factory. These tests pin that
order, because a manager created before the migration would resolve a partial
configuration.

The platforms, the reload of the thermostats and the VTherm registration are
replaced by recorders: what is under test is the sequence, not Home Assistant.
"""

from __future__ import annotations

import asyncio
from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CoreState

from custom_components.vtherm_heating_failure_detection import async_setup_entry
from custom_components.vtherm_heating_failure_detection import config_store as migration
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_DELAY_MINUTES,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    DOMAIN,
)
from helpers import FakeConfigEntries, FakeHass

UID = "vt-uid-1"


class RecordingEntries(FakeConfigEntries):
    """The registry, plus the entry points ``async_setup_entry`` awaits."""

    def __init__(self) -> None:
        super().__init__()
        self.calls: list[str] = []

    async def async_forward_entry_setups(
        self, entry: ConfigEntry, platforms: Any
    ) -> None:
        del platforms
        self.calls.append("forward")

    async def async_unload_platforms(self, entry: ConfigEntry, platforms: Any) -> bool:
        del entry, platforms
        return True


class Recorder(FakeHass):
    """A fake runtime that records the order of the setup steps."""

    def __init__(self) -> None:
        super().__init__()
        self.config_entries = RecordingEntries()
        self.state = CoreState.not_running


@pytest.fixture(name="hass")
def hass_fixture() -> Recorder:
    return Recorder()


def _seed_global(hass: Recorder) -> ConfigEntry:
    """An installation that already owns its global entry."""
    return hass.config_entries.add_plugin_entry(
        data={CONF_DELAY_MINUTES: 20}, title="Heating failure defaults"
    )


def _setup(hass: Recorder, entry: ConfigEntry) -> bool:
    """Run ``async_setup_entry`` with the VTherm registration replaced."""
    real_migrate = migration.async_migrate_dedicated_entries

    def fake_register(hass_: Any, factory: Any) -> None:
        del hass_, factory
        hass.config_entries.calls.append("factory")

    async def recording_migrate(hass_: Any, reader: Any = None) -> int:
        hass.config_entries.calls.append("migrate")
        return await real_migrate(hass_, reader)

    with (
        patch(
            "custom_components.vtherm_heating_failure_detection.register_factory",
            side_effect=fake_register,
        ),
        patch(
            "custom_components.vtherm_heating_failure_detection."
            "async_migrate_dedicated_entries",
            side_effect=recording_migrate,
        ),
        patch(
            "custom_components.vtherm_heating_failure_detection.read_legacy_values",
            return_value=None,
        ),
    ):
        return asyncio.run(async_setup_entry(hass, entry))


def test_the_migration_runs_before_the_factory_is_registered(hass: Recorder) -> None:
    """A manager is never created on a configuration the migration has not completed."""
    entry = _seed_global(hass)

    assert _setup(hass, entry) is True

    assert hass.config_entries.calls == ["migrate", "factory", "forward"]


def test_the_global_entry_is_created_before_the_migration(hass: Recorder) -> None:
    """The migration reads the global entry, so it must already exist."""
    created: list[str] = []

    async def fake_add(entry_: ConfigEntry) -> None:
        created.append(entry_.unique_id or "")

    hass.config_entries.async_add = fake_add  # type: ignore[method-assign]
    entry = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )

    assert _setup(hass, entry) is True
    assert created == [DOMAIN]


def test_no_second_global_entry_is_created(hass: Recorder) -> None:
    """Setup twice on an installation that already has its global entry."""
    added: list[ConfigEntry] = []

    async def fake_add(entry_: ConfigEntry) -> None:
        added.append(entry_)

    hass.config_entries.async_add = fake_add  # type: ignore[arg-type]
    entry = _seed_global(hass)

    assert _setup(hass, entry) is True
    assert added == []


def test_a_failing_migration_leaves_the_entry_untouched(hass: Recorder) -> None:
    """A registry that refuses the write does not prevent the plugin from loading."""
    entry = _seed_global(hass)
    dedicated = hass.config_entries.add_plugin_entry(
        data={CONF_TEMPERATURE_DELTA: 1.0}, target=UID
    )
    before = dict(dedicated.data)

    def refuse(entry_: ConfigEntry, **kwargs: Any) -> None:
        if entry_.entry_id == dedicated.entry_id:
            raise RuntimeError("registry is locked")
        for key, value in kwargs.items():
            object.__setattr__(entry_, key, value)

    hass.config_entries.async_update_entry = refuse  # type: ignore[method-assign]

    assert _setup(hass, entry) is True
    assert dict(dedicated.data) == before
    assert migration.is_complete(dedicated) is False


def test_a_thermostat_entry_is_migrated_on_load(hass: Recorder) -> None:
    """The real migration runs on load and completes a partial dedicated entry."""
    entry = _seed_global(hass)
    dedicated = hass.config_entries.add_plugin_entry(
        data={CONF_HEATING_PERCENT_THRESHOLD: 0.7}, target=UID
    )

    assert _setup(hass, entry) is True
    assert migration.is_complete(dedicated) is True
    assert dedicated.data[CONF_DELAY_MINUTES] == 20
    assert dedicated.data[CONF_HEATING_PERCENT_THRESHOLD] == 0.7
