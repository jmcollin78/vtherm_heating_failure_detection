"""Recognising a Versatile Thermostat, and reloading the ones that changed.

A Versatile Thermostat does not fill ``ConfigEntry.unique_id``: the identity of a
thermostat is the ``unique_id`` of the climate entity it registers, and that
value is the ``entry_id`` of its config entry. Code reading the config entry's
``unique_id`` found nothing, so the thermostat was invisible to this integration.

One source of truth for that identity, ``config_store.thermostat_unique_ids`` and
``config_store.thermostat_entry``, is what these tests pin, along with the two
reload helpers built on it.
"""

from __future__ import annotations

import asyncio
from typing import Any

import pytest

from custom_components.vtherm_heating_failure_detection import (
    _reload_thermostats,
    config_store,
    reload_thermostat,
)
from custom_components.vtherm_heating_failure_detection.const import DOMAIN
from helpers import (
    FakeEntityEntry,
    FakeEntityRegistry,
    FakeHass,
)

VT_DOMAIN = "versatile_thermostat"


@pytest.fixture(name="hass")
def hass_fixture() -> FakeHass:
    """Provide a fake Home Assistant runtime."""
    return FakeHass()


@pytest.fixture(name="entity_registry", autouse=True)
def entity_registry_fixture(
    hass: FakeHass, monkeypatch: pytest.MonkeyPatch
) -> FakeEntityRegistry:
    """Answer the configuration store's registry lookups from the fake ``hass``.

    Home Assistant's real registry is backed by a storage file, so the lookup is
    redirected while the code path stays the one production takes.
    """
    registry = hass.entity_registry
    monkeypatch.setattr(config_store.er, "async_get", lambda _hass: registry)
    return registry


def _add_thermostat(
    hass: FakeHass,
    registry: FakeEntityRegistry,
    identity: str,
    *,
    config_entry_unique_id: str | None = None,
    with_climate: bool = True,
) -> Any:
    """Declare one thermostat the way Versatile Thermostat declares it.

    The config entry carries no ``unique_id``, its identity is its ``entry_id``,
    and the climate entity it registers carries that same value as its own
    ``unique_id``.
    """
    entry = hass.config_entries.add_thermostat_entry(
        identity, config_entry_unique_id=config_entry_unique_id
    )
    if with_climate:
        registry.add(
            FakeEntityEntry(
                entity_id=f"climate.{identity}",
                domain="climate",
                platform=VT_DOMAIN,
                unique_id=entry.entry_id,
                config_entry_id=entry.entry_id,
            )
        )
    return entry


# ---------------------------------------------------------------------------
# Recognising a thermostat
# ---------------------------------------------------------------------------


def test_a_thermostat_is_recognised_without_a_config_entry_unique_id(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """The identity comes from the climate entity, not from the config entry."""
    entry = _add_thermostat(hass, entity_registry, "vt-living")

    assert entry.unique_id is None
    assert config_store.thermostat_unique_ids(hass) == ["vt-living"]


def test_a_thermostat_without_a_climate_entity_is_not_reported(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """A thermostat that has not created its climate entity yet is not covered.

    There is nothing to attach a sensor to, and no state to watch: reporting it
    would create an entity the user cannot use.
    """
    _add_thermostat(hass, entity_registry, "vt-living", with_climate=False)

    assert config_store.thermostat_unique_ids(hass) == []


def test_a_thermostat_is_reported_once_whatever_its_entity_count(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """A second climate entity of the same thermostat does not duplicate it."""
    entry = _add_thermostat(hass, entity_registry, "vt-living")
    entity_registry.add(
        FakeEntityEntry(
            entity_id="climate.living_second",
            domain="climate",
            platform=VT_DOMAIN,
            unique_id=entry.entry_id,
            config_entry_id=entry.entry_id,
        )
    )

    assert config_store.thermostat_unique_ids(hass) == ["vt-living"]


def test_an_entity_of_another_platform_is_ignored(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """Only the climate entity registered by the thermostat identifies it."""
    entry = hass.config_entries.add_thermostat_entry("vt-living")
    entity_registry.add(
        FakeEntityEntry(
            entity_id="sensor.living_temperature",
            domain="sensor",
            platform=VT_DOMAIN,
            unique_id=entry.entry_id,
            config_entry_id=entry.entry_id,
        )
    )
    entity_registry.add(
        FakeEntityEntry(
            entity_id="climate.other",
            domain="climate",
            platform="another_integration",
            unique_id=entry.entry_id,
            config_entry_id=entry.entry_id,
        )
    )

    assert config_store.thermostat_unique_ids(hass) == []


def test_a_thermostat_is_found_from_its_identity(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """The config entry is resolved from the identity, not from ``unique_id``."""
    entry = _add_thermostat(hass, entity_registry, "vt-living")

    assert config_store.thermostat_entry(hass, "vt-living") is entry


def test_a_thermostat_filling_unique_id_keeps_being_recognised(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """A thermostat that one day fills ``unique_id`` does not fall out of scope.

    The identity the rest of the integration passes around is the climate
    entity's, so the entry must be resolvable from it even when the entry also
    carries a ``unique_id`` of its own.
    """
    entry = _add_thermostat(
        hass,
        entity_registry,
        "vt-living",
        config_entry_unique_id="vt-living-declared",
    )

    assert config_store.thermostat_entry(hass, "vt-living") is entry


def test_an_unknown_identity_resolves_to_nothing(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """An identity no thermostat carries is answered with ``None``."""
    _add_thermostat(hass, entity_registry, "vt-living")

    assert config_store.thermostat_entry(hass, "vt-gone") is None


# ---------------------------------------------------------------------------
# Reloading the thermostats whose values changed
# ---------------------------------------------------------------------------


def test_a_dedicated_change_reloads_only_its_thermostat(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """A dedicated entry changes one thermostat, so only it restarts."""
    mine = _add_thermostat(hass, entity_registry, "vt-living")
    _add_thermostat(hass, entity_registry, "vt-office")
    dedicated = hass.config_entries.add_plugin_entry(target="vt-living")

    asyncio.run(_reload_thermostats(hass, dedicated))

    assert hass.config_entries.reloaded == [mine.entry_id]


def test_a_global_change_reloads_the_thermostats_it_covers(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """The global entry only changes the values of the thermostats it covers."""
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    covered = _add_thermostat(hass, entity_registry, "vt-living")
    _add_thermostat(hass, entity_registry, "vt-office")
    hass.config_entries.add_plugin_entry(target="vt-office")

    asyncio.run(_reload_thermostats(hass, global_entry))

    assert hass.config_entries.reloaded == [covered.entry_id]


def test_a_change_without_a_source_entry_reloads_every_thermostat(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """With no source entry, nothing is known to be unaffected."""
    first = _add_thermostat(hass, entity_registry, "vt-living")
    second = _add_thermostat(hass, entity_registry, "vt-office")

    asyncio.run(_reload_thermostats(hass))

    assert sorted(hass.config_entries.reloaded) == sorted(
        [first.entry_id, second.entry_id]
    )


def test_reloading_one_thermostat_answers_whether_it_happened(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """A named thermostat is reloaded, and the caller learns it worked."""
    entry = _add_thermostat(hass, entity_registry, "vt-living")

    assert asyncio.run(reload_thermostat(hass, "vt-living")) is True
    assert hass.config_entries.reloaded == [entry.entry_id]


def test_reloading_an_unknown_thermostat_reports_nothing_to_do(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """An identity no thermostat carries reloads nothing and says so."""
    _add_thermostat(hass, entity_registry, "vt-living")

    assert asyncio.run(reload_thermostat(hass, "vt-gone")) is False
    assert hass.config_entries.reloaded == []


def test_reloading_the_global_scope_spares_the_dedicated_thermostats(
    hass: FakeHass, entity_registry: FakeEntityRegistry
) -> None:
    """The global scope reloads the covered thermostats, and only those."""
    covered = _add_thermostat(hass, entity_registry, "vt-living")
    _add_thermostat(hass, entity_registry, "vt-office")
    hass.config_entries.add_plugin_entry(target="vt-office")

    assert asyncio.run(reload_thermostat(hass)) is True
    assert hass.config_entries.reloaded == [covered.entry_id]


def test_reloading_the_global_scope_without_a_thermostat_does_nothing(
    hass: FakeHass,
) -> None:
    """An installation without a thermostat has nothing to reload."""
    hass.config_entries.add_plugin_entry(unique_id=DOMAIN)

    assert asyncio.run(reload_thermostat(hass)) is False
    assert hass.config_entries.reloaded == []
