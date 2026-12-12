"""Creating the failure sensor and linking it to the thermostat device.

A sensor per covered thermostat, attached to the thermostat device, is the
visible contract of the integration. These tests pin the two shapes of a global
entry (only the thermostats without a dedicated entry are covered), the two ways
the thermostat device is resolved, and the one way the sensor may join it.

That last point is the fragile one. Home Assistant resolves every ``DeviceInfo``
within the config entry that emits it, so describing a thermostat's device by its
identifiers does not link to it: it creates a second device owned by this plugin.
The sensors must therefore carry ``device_entry`` and no ``device_info`` at all,
which is what these tests assert directly.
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
        config_entry_id: str | None = None,
    ) -> None:
        self.entity_id = entity_id
        self.domain = domain
        self.platform = platform
        self.unique_id = unique_id
        self.device_id = device_id
        self.config_entry_id = config_entry_id
        self.disabled_by: str | None = None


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
    """The instance API of the device registry.

    A lookup by device ID, and the removal the cleanup uses. Both go through the
    instance in Home Assistant, so they go through the instance here too.
    """

    def __init__(self, devices: dict[str, Any]) -> None:
        self._devices = devices

    def async_get(self, device_id: str) -> Any:
        return self._devices.get(device_id)

    def async_remove_device(self, device_id: str) -> None:
        self._devices.pop(device_id, None)


class FakeDeviceRegistry:
    """Stand-in for the ``device_registry`` module used by the platform.

    The platform calls the module two ways, so the module and its instance are
    two different objects: ``async_get(hass)`` returns the instance API, and
    ``async_entries_for_config_entry(registry, entry_id)`` answers with the
    devices attached to one config entry.

    Every device is owned by one config entry, as Home Assistant now requires.
    The platform never asks this double to create a device: the sensors join an
    existing one, so creating any device here would be the defect, and the tests
    assert that none is created.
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
            config_entry_id=config_entry_id,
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
            if device.config_entry_id == config_entry_id
        ]


class FakeRegistries:
    """Install both fake registries in the platform module.

    The platform reaches the device registry through the module rather than
    through an object, so the module itself is replaced: a lookup by ID and a
    lookup by config entry both have to answer. The entity registry comes from
    ``hass``, so a module reading it through Home Assistant and a test reading it
    directly see the same rows.
    """

    def __init__(self, monkeypatch: pytest.MonkeyPatch, hass: FakeHass) -> None:
        self.entities = hass.entity_registry
        self.devices = FakeDeviceRegistry()
        monkeypatch.setattr(binary_sensor.er, "async_get", lambda _hass: self.entities)
        monkeypatch.setattr(binary_sensor, "dr", self.devices)

    def add_thermostat(self, hass: FakeHass, unique_id: str, name: str) -> Any:
        """Declare one VTherm: its config entry, its climate entity, its device.

        The climate entity is what carries the thermostat identity, and its
        ``unique_id`` is the entry ID of the config entry, exactly as a real
        VTherm registers it. The config entry itself keeps ``unique_id`` empty,
        which is what a real VTherm does.
        """
        entry = hass.config_entries.add_thermostat_entry(unique_id)
        self.devices.add(f"dev-{unique_id}", unique_id, entry.entry_id, name)
        self.entities.add(
            FakeEntityEntry(
                entity_id=f"climate.{unique_id}",
                domain="climate",
                platform=VT_DOMAIN,
                unique_id=entry.entry_id,
                device_id=f"dev-{unique_id}",
                config_entry_id=entry.entry_id,
            )
        )
        return entry


def _setup(hass: FakeHass, entry: Any) -> list[Any]:
    """Run the platform setup and return the entities it created."""

    async def run() -> list[Any]:
        created: list[Any] = []
        await async_setup_entry(hass, entry, created.extend)
        return created

    return asyncio.run(run())


def _identifiers(created: list[Any], index: int = 0) -> set[tuple[str, str]]:
    """Return the identifiers of the device one created entity joined.

    The entity joins the thermostat's *existing* device through ``device_entry``,
    which is the only way to reach a device another integration owns: a
    ``DeviceInfo`` is resolved against the emitting config entry, so describing a
    foreign device with its identifiers creates a second device instead of
    linking to the first.
    """
    return created[index].device_entry.identifiers


def test_global_entry_covers_every_unclaimed_thermostat(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The global entry creates one sensor per thermostat without a dedicated entry."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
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
    registries = FakeRegistries(monkeypatch, hass)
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
    registries = FakeRegistries(monkeypatch, hass)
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

    assert [entity.unique_id for entity in created] == ["vt-living_heating_failure_state"]
    assert created[0].device_entry.id == "dev-vt-living"
    assert registries.entities.updates == [
        (
            "binary_sensor.living_heating_failure",
            {"config_entry_id": global_entry.entry_id, "device_id": "dev-vt-living"},
        )
    ]


def test_the_device_is_found_from_the_config_entry_when_the_climate_is_not(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The config entry is the fallback route to the thermostat device.

    The climate entity carries the thermostat identity, so it stays: only its
    device link is missing, which is what sends the lookup down the fallback.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    entry = registries.add_thermostat(hass, "vt-living", "Living")
    registries.entities.async_get("climate.vt-living").device_id = None

    created = _setup(hass, global_entry)

    assert entry.unique_id is None
    assert created[0].device_entry.id == "dev-vt-living"
    assert _identifiers(created) == {(VT_DOMAIN, "vt-living")}


def test_the_climate_entity_route_wins_over_the_config_entry_fallback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A registered climate entity is the direct route to the right device."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.devices.add("dev-climate", "vt-living", "vt-other", "Living climate")
    registries.entities.async_get("climate.vt-living").device_id = "dev-climate"

    created = _setup(hass, global_entry)

    assert binary_sensor._async_vtherm_device_id(hass, "vt-living") == "dev-climate"
    assert created[0].device_entry.id == "dev-climate"


def test_the_sensor_joins_the_thermostat_device_instead_of_creating_one(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """No device is ever created: the sensor joins the thermostat's own device.

    Describing the thermostat device with a ``DeviceInfo`` copied its
    identifiers but not its owner, so Home Assistant filed the sensors under a
    second device owned by this plugin and the thermostat page stayed empty.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    thermostat_entry = registries.add_thermostat(hass, "vt-living", "Living")

    created = _setup(hass, global_entry)

    assert created[0].device_entry.id == "dev-vt-living"
    assert created[0].device_entry.config_entry_id == thermostat_entry.entry_id
    assert created[0].device_info is None
    # No device was added: the thermostat's own device is the one and only.
    assert set(registries.devices.devices) == {"dev-vt-living"}


def test_a_thermostat_without_a_config_entry_unique_id_is_still_recognised(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A real VTherm leaves ``ConfigEntry.unique_id`` empty and is still covered."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    entry = registries.add_thermostat(hass, "vt-living", "Living")
    assert entry.unique_id is None

    created = _setup(hass, global_entry)

    assert [entity._attr_unique_id for entity in created] == [
        "vt-living_heating_failure_state"
    ]


def test_a_disabled_thermostat_still_gets_its_sensor(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A disabled thermostat keeps its sensor, which stays inert until enabled.

    The sensor of a disabled thermostat is created before the thermostat itself
    loads, and disappeared with it: the entity is created here from the registry
    entry alone, which a disabled thermostat still has.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.entities.async_get("climate.vt-living").disabled_by = "user"

    created = _setup(hass, global_entry)

    assert [entity._attr_unique_id for entity in created] == [
        "vt-living_heating_failure_state"
    ]
    assert _identifiers(created) == {(VT_DOMAIN, "vt-living")}


def test_a_thermostat_without_a_device_still_gets_its_sensor(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """An unresolvable device leaves the sensor created, simply unattached."""
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    entry = registries.add_thermostat(hass, "vt-living", "Living")
    registries.entities.async_get("climate.vt-living").device_id = None
    registries.devices.devices.clear()

    created = _setup(hass, global_entry)

    assert entry.entry_id == "vt-living"
    assert len(created) == 1
    assert created[0].device_entry is None


def test_a_device_an_earlier_version_duplicated_is_removed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The empty duplicate a previous version created is cleaned up.

    That version emitted a ``DeviceInfo`` carrying the thermostat identifiers,
    which Home Assistant resolved into a device owned by this plugin. The sensors
    now live on the thermostat device, so the duplicate holds no entity and is
    removed.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.devices.add(
        "dev-duplicate", "vt-living", global_entry.entry_id, "Living"
    )

    _setup(hass, global_entry)

    assert "dev-duplicate" not in registries.devices.devices
    assert "dev-vt-living" in registries.devices.devices


def test_a_duplicate_still_holding_an_entity_is_kept(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A device carrying an entity is never removed, duplicate or not.

    A user may have put an entity on it, and the cleanup only claims devices that
    are provably empty.
    """
    hass = FakeHass()
    registries = FakeRegistries(monkeypatch, hass)
    global_entry = hass.config_entries.add_plugin_entry(unique_id=DOMAIN)
    registries.add_thermostat(hass, "vt-living", "Living")
    registries.devices.add(
        "dev-duplicate", "vt-living", global_entry.entry_id, "Living"
    )
    registries.entities.add(
        FakeEntityEntry(
            "sensor.user_added",
            "sensor",
            DOMAIN,
            "user_added",
            device_id="dev-duplicate",
            config_entry_id=global_entry.entry_id,
        )
    )

    _setup(hass, global_entry)

    assert "dev-duplicate" in registries.devices.devices
