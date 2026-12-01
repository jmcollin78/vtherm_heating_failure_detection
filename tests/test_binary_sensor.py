"""Creating the failure sensor and linking it to the thermostat device.

A sensor per covered thermostat, attached to the thermostat device, is the
visible contract of the integration. These tests pin the two shapes of a global
entry (only the thermostats without a dedicated entry are covered) and the two
ways the thermostat device is resolved.
"""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from typing import Any

import pytest

from custom_components.vtherm_heating_failure_detection import binary_sensor
from custom_components.vtherm_heating_failure_detection.binary_sensor import (
    async_setup_entry,
)
from custom_components.vtherm_heating_failure_detection.const import DOMAIN
from helpers import FakeHass

VT_DOMAIN = "versatile_thermostat"


class FakeEntityEntry:
    """One row of the entity registry."""

    def __init__(
        self,
        entity_id: str,
        domain: str,
        platform: str,
        unique_id: str,
        device_id: str | None = None,
    ) -> None:
        self.entity_id = entity_id
        self.domain = domain
        self.platform = platform
        self.unique_id = unique_id
        self.device_id = device_id


class FakeEntityRegistry:
    """The subset of the entity registry the platform reads and repairs."""

    def __init__(self) -> None:
        self.entities: dict[str, FakeEntityEntry] = {}
        self.updates: list[tuple[str, dict[str, Any]]] = []

    def add(self, entry: FakeEntityEntry) -> FakeEntityEntry:
        self.entities[entry.entity_id] = entry
        return entry

    def async_get_entity_id(
        self, domain: str, platform: str, unique_id: str
    ) -> str | None:
        for entry in self.entities.values():
            if (
                entry.domain == domain
                and entry.platform == platform
                and entry.unique_id == unique_id
            ):
                return entry.entity_id
        return None

    def async_get(self, entity_id: str) -> FakeEntityEntry | None:
        return self.entities.get(entity_id)

    def async_update_entity(self, entity_id: str, **kwargs: Any) -> None:
        self.updates.append((entity_id, kwargs))
        for key, value in kwargs.items():
            if key != "new_entity_id":
                setattr(self.entities[entity_id], key, value)

    def async_remove(self, entity_id: str) -> None:
        self.entities.pop(entity_id, None)


class FakeDeviceRegistryView:
    """The instance API of the device registry: a lookup by device ID."""

    def __init__(self, devices: dict[str, Any]) -> None:
        self._devices = devices

    def async_get(self, device_id: str) -> Any:
        return self._devices.get(device_id)


class FakeDeviceRegistry:
    """Stand-in for the ``device_registry`` module used by the platform.

    The platform calls the module two ways, so the module and its instance are
    two different objects: ``async_get(hass)`` returns the instance API, and
    ``async_entries_for_config_entry(registry, entry_id)`` answers with the
    devices attached to one config entry.
    """

    def __init__(self) -> None:
        self.devices: dict[str, Any] = {}
        self.registry = FakeDeviceRegistryView(self.devices)

    def add(
        self,
        device_id: str,
        unique_id: str,
        config_entry_id: str,
        name: str,
    ) -> None:
        """Declare one device, owned by one config entry.

        The identifier carries the thermostat unique ID, while the config entry
        membership carries its entry ID: the two are what the two lookup routes
        read, and keeping them distinct is what makes the routes distinguishable
        in a test.
        """
        self.devices[device_id] = SimpleNamespace(
            id=device_id,
            name=name,
            name_by_user=None,
            identifiers={(VT_DOMAIN, unique_id)},
            config_entries={config_entry_id},
        )

    def async_get(self, hass: Any) -> FakeDeviceRegistryView:
        """Return the instance API, as the Home Assistant helper does."""
        del hass
        return self.registry

    def async_entries_for_config_entry(
        self, registry: FakeDeviceRegistryView, config_entry_id: str
    ) -> list[Any]:
        """Return the devices attached to one config entry."""
        del registry
        return [
            device
            for device in self.devices.values()
            if config_entry_id in device.config_entries
        ]


@pytest.fixture(name="hass")
def hass_fixture() -> FakeHass:
    """Provide a fake Home Assistant runtime."""
    return FakeHass()


class FakeRegistries:
    """Install both fake registries in the platform module.

    The platform reaches the device registry through the module rather than
    through an object, so the module itself is replaced: a lookup by ID and a
    lookup by config entry both have to answer.
    """

    def __init__(self, monkeypatch: pytest.MonkeyPatch) -> None:
        self.entities = FakeEntityRegistry()
        self.devices = FakeDeviceRegistry()
        monkeypatch.setattr(binary_sensor.er, "async_get", lambda _hass: self.entities)
        monkeypatch.setattr(binary_sensor, "dr", self.devices)

    def add_thermostat(self, hass: FakeHass, unique_id: str, name: str) -> Any:
        """Declare one VTherm: its config entry and the device it owns."""
        entry = hass.config_entries.add_thermostat_entry(unique_id)
        self.devices.add(f"dev-{unique_id}", unique_id, entry.entry_id, name)
        return entry


def _setup(hass: FakeHass, entry: Any) -> list[Any]:
    """Run the platform setup and return the entities it created."""

    async def run() -> list[Any]:
        created: list[Any] = []
        await async_setup_entry(hass, entry, created.extend)
        return created

    return asyncio.run(run())


def _identifiers(created: list[Any], index: int = 0) -> set[tuple[str, str]]:
    """Return the device identifiers of one created entity."""
    return created[index]._attr_device_info["identifiers"]


def test_global_entry_covers_every_unclaimed_thermostat(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The global entry creates one sensor per thermostat without a dedicated entry."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.add_thermostat(hass, "vt-office", "Office")
    hass.config_entries.add_plugin_entry(target="vt-office")

    created = _setup(hass, global_entry)

    assert [entity._attr_unique_id for entity in created] == [
        "vt-living_heating_failure_state"
    ]
    assert _identifiers(created) == {(VT_DOMAIN, "vt-living")}


def test_a_target_stored_in_data_is_not_seen_as_a_global_entry(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A dedicated entry keeps its target in data, with options left empty.

    Reading ``options or data`` reported such an entry as global, which made it
    exclude every plugin entry instead of creating its own sensor.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch)
    dedicated = hass.config_entries.add_plugin_entry(target="vt-living")
    assert dedicated.options == {}
    registries.add_thermostat(hass, "vt-living", "Living")

    created = _setup(hass, dedicated)

    assert [entity._attr_unique_id for entity in created] == [
        "vt-living_heating_failure_state"
    ]


def test_an_existing_sensor_gets_its_device_link_repaired(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A registry row without a device is repaired instead of being skipped."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.entities.add(
        FakeEntityEntry(
            "binary_sensor.living_heating_failure",
            "binary_sensor",
            DOMAIN,
            "vt-living_heating_failure_state",
        )
    )

    created = _setup(hass, global_entry)

    assert created == []
    assert registries.entities.updates == [
        (
            "binary_sensor.living_heating_failure",
            {"config_entry_id": global_entry.entry_id, "device_id": "dev-vt-living"},
        )
    ]


def test_the_device_is_found_from_the_config_entry_when_the_climate_is_not(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The config entry is the fallback route to the thermostat device."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")

    created = _setup(hass, global_entry)

    assert _identifiers(created) == {(VT_DOMAIN, "vt-living")}


def test_the_climate_entity_route_wins_over_the_config_entry_fallback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A registered climate entity is the direct route to the right device."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.devices.add("dev-climate", "vt-living", "vt-other", "Living climate")
    registries.entities.add(
        FakeEntityEntry(
            "climate.living",
            "climate",
            VT_DOMAIN,
            "vt-living",
            device_id="dev-climate",
        )
    )

    created = _setup(hass, global_entry)

    assert binary_sensor._async_vtherm_device_id(hass, "vt-living") == "dev-climate"
    assert _identifiers(created) == {(VT_DOMAIN, "vt-living")}


def test_a_thermostat_without_a_device_still_gets_its_sensor(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """An unresolvable device leaves the sensor created, simply unattached."""
    hass = FakeHass()
    FakeRegistries(monkeypatch)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    hass.config_entries.add_thermostat_entry("vt-living")

    created = _setup(hass, global_entry)

    assert len(created) == 1
    assert created[0]._attr_device_info is None
