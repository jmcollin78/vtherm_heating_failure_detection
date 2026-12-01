"""Binary sensor exposing an active heating or cooling failure."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    DOMAIN as BINARY_SENSOR_DOMAIN,
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.components.climate import DOMAIN as CLIMATE_DOMAIN
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers import entity_registry as er
from vtherm_api.log_collector import get_vtherm_logger

from .config_store import thermostat_entry, thermostat_unique_ids
from .const import CONF_VTHERM_UNIQUE_ID, DOMAIN, SIGNAL_MANAGER_UPDATED

_LOGGER = get_vtherm_logger(__name__)

VT_DOMAIN = "versatile_thermostat"


def _entry_values(entry: ConfigEntry) -> dict[str, Any]:
    """Return the values an entry declares, options taking precedence over data.

    The write paths store the settings in ``data`` and clear ``options``, but an
    entry written by Home Assistant's own flow may keep the target in either
    mapping. Merging the two covers both shapes, where reading ``options or
    data`` alone would report a covered thermostat as an uncovered one.
    """
    return {**entry.data, **(entry.options or {})}


def _covered_thermostats(hass: HomeAssistant) -> set[str]:
    """Return the unique ids of the thermostats a dedicated entry targets."""
    return {
        target
        for target in (
            _entry_values(plugin_entry).get(CONF_VTHERM_UNIQUE_ID)
            for plugin_entry in hass.config_entries.async_entries(DOMAIN)
        )
        if target
    }


def _async_vtherm_device_id(
    hass: HomeAssistant, thermostat_unique_id: str
) -> str | None:
    """Return the device registry ID of a VTherm from its stable unique ID.

    The entity registry is the direct route: a VTherm climate entity is
    registered under ``(climate, versatile_thermostat, <unique id>)`` and points
    at its device. The thermostat's config entry is the fallback, for a
    thermostat whose climate entity is registered without a device link: the
    entry is then found from the same identity, and its device is used instead.
    Returning ``None`` is what makes the sensor created without a device link,
    so both routes are tried before giving up.
    """
    registry = er.async_get(hass)
    climate_entity_id = registry.async_get_entity_id(
        CLIMATE_DOMAIN, VT_DOMAIN, thermostat_unique_id
    )
    if climate_entity_id is not None:
        climate_entry = registry.async_get(climate_entity_id)
        if climate_entry is not None and climate_entry.device_id is not None:
            return climate_entry.device_id

    vtherm_config_entry = thermostat_entry(hass, thermostat_unique_id)
    if vtherm_config_entry is None:
        return None
    devices = dr.async_entries_for_config_entry(
        dr.async_get(hass), vtherm_config_entry.entry_id
    )
    return devices[0].id if devices else None


def _async_vtherm_device(
    hass: HomeAssistant, thermostat_unique_id: str
) -> dr.DeviceEntry | None:
    """Return the existing device of a VTherm, or ``None``.

    A ``DeviceInfo`` cannot express this link: since Home Assistant 2026.8 a
    device belongs to a single config entry, and ``DeviceInfo`` is always
    resolved against the emitting entry. Describing the VTherm device with its
    identifiers therefore creates a *second* device owned by this plugin, not a
    link to the thermostat's own device. ``Entity.device_entry`` is the
    supported way to join a device another integration owns: it is handed to
    the entity registry unchanged, and the registry only checks that the device
    exists.
    """
    device_id = _async_vtherm_device_id(hass, thermostat_unique_id)
    if device_id is None:
        return None
    return dr.async_get(hass).async_get(device_id)


def _async_remove_orphan_devices(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Remove devices an earlier version duplicated from a thermostat.

    Previous versions described the VTherm device by copying its identifiers into
    a ``DeviceInfo``. Home Assistant resolves that description against the
    emitting entry, so it created a second device owned by this plugin and put
    the sensors on it. Now that the sensors link to the thermostat's own device,
    those duplicates are empty. Only a device owned by this entry, carrying a
    thermostat identifier and holding no entity at all is removed, so nothing a
    user built on such a device is lost.
    """
    device_registry = dr.async_get(hass)
    occupied = {
        item.device_id
        for item in er.async_get(hass).entities.values()
        if item.device_id is not None
    }
    for device in dr.async_entries_for_config_entry(device_registry, entry.entry_id):
        if not any(domain == VT_DOMAIN for domain, _ in device.identifiers):
            continue
        if device.id in occupied:
            continue
        device_registry.async_remove_device(device.id)
        _LOGGER.debug(
            "%s - removed the device %s this plugin had duplicated from a "
            "thermostat",
            DOMAIN,
            device.id,
        )


def _async_take_legacy_entity_id(
    hass: HomeAssistant, thermostat_unique_id: str
) -> str | None:
    """Release an inactive legacy sensor ID so the plugin can retain it.

    Entity registry identity includes the integration platform, so Home Assistant
    cannot transfer a registry entry from the core domain to this plugin. When
    the legacy sensor has already been unloaded, remove only its stale registry
    entry and reuse its entity ID as the suggested ID of the plugin entity.
    """
    registry = er.async_get(hass)
    device_id = _async_vtherm_device_id(hass, thermostat_unique_id)
    if device_id is None:
        return None

    for candidate in registry.entities.values():
        if (
            candidate.domain == BINARY_SENSOR_DOMAIN
            and candidate.platform == VT_DOMAIN
            and candidate.device_id == device_id
            and candidate.unique_id.endswith("_heating_failure_state")
        ):
            if hass.states.get(candidate.entity_id) is not None:
                return None
            registry.async_remove(candidate.entity_id)
            return candidate.entity_id
    return None


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities
) -> None:
    """Create sensors for targeted entries or every VTherm using global defaults."""
    target = _entry_values(entry).get(CONF_VTHERM_UNIQUE_ID)
    if target:
        unique_ids = [target]
    else:
        covered = _covered_thermostats(hass)
        unique_ids = [
            identity
            for identity in thermostat_unique_ids(hass)
            if identity not in covered
        ]
    _LOGGER.debug(
        "%s - sensor setup for entry %s: %s thermostat(s) targeted %s",
        DOMAIN,
        entry.entry_id,
        len(unique_ids),
        unique_ids,
    )

    registry = er.async_get(hass)
    entities = []
    for unique_id in unique_ids:
        sensor_unique_id = f"{unique_id}_heating_failure_state"
        device_id = _async_vtherm_device_id(hass, unique_id)
        device = _async_vtherm_device(hass, unique_id)
        legacy_entity_id = _async_take_legacy_entity_id(hass, unique_id)
        existing_entity_id = registry.async_get_entity_id(
            BINARY_SENSOR_DOMAIN, DOMAIN, sensor_unique_id
        )
        if existing_entity_id:
            # An entity already in the registry is not added again: Home
            # Assistant would only re-read the existing entry, so a missing
            # device link would stay missing. The link is repaired here.
            update_kwargs = {"config_entry_id": entry.entry_id}
            if legacy_entity_id and existing_entity_id != legacy_entity_id:
                update_kwargs["new_entity_id"] = legacy_entity_id
            if device_id is not None:
                update_kwargs["device_id"] = device_id
            registry.async_update_entity(existing_entity_id, **update_kwargs)
            _LOGGER.debug(
                "%s - repaired existing sensor %s (device %s)",
                DOMAIN,
                existing_entity_id,
                device_id,
            )
            continue
        if device_id is None:
            _LOGGER.debug(
                "%s - no climate entity is registered for %s, creating its sensor "
                "without a device link",
                DOMAIN,
                unique_id,
            )
        entities.append(
            HeatingFailureBinarySensor(
                hass,
                unique_id,
                legacy_entity_id,
                device,
            )
        )
    if entities:
        async_add_entities(entities)
    _async_remove_orphan_devices(hass, entry)


class HeatingFailureBinarySensor(BinarySensorEntity):
    """Expose the aggregate state of a plugin heating-failure manager."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    _attr_icon = "mdi:radiator-off"

    def __init__(
        self,
        hass: HomeAssistant,
        thermostat_unique_id: str,
        legacy_entity_id: str | None = None,
        device: dr.DeviceEntry | None = None,
    ) -> None:
        self._hass = hass
        self._thermostat_unique_id = thermostat_unique_id
        self._attr_unique_id = f"{thermostat_unique_id}_heating_failure_state"
        self._attr_translation_key = "heating_failure_state"
        self._attr_has_entity_name = True
        # Joining the thermostat's own device, which another integration owns,
        # is done with ``device_entry``. A ``device_info`` would be resolved
        # against this plugin's config entry and create a separate device.
        self.device_entry = device
        self._legacy_object_id = (
            legacy_entity_id.removeprefix(f"{BINARY_SENSOR_DOMAIN}.")
            if legacy_entity_id is not None
            else None
        )

    @property
    def suggested_object_id(self) -> str | None:
        """Reuse the historical object ID when the legacy registry entry was stale."""
        return self._legacy_object_id or super().suggested_object_id

    @property
    def is_on(self) -> bool:
        manager = (
            self._hass.data.get(DOMAIN, {})
            .get("managers", {})
            .get(self._thermostat_unique_id)
        )
        return bool(manager and manager.is_failure_detected)

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(
                self._hass, SIGNAL_MANAGER_UPDATED, self._manager_updated
            )
        )

    @callback
    def _manager_updated(self, thermostat_unique_id: str) -> None:
        if thermostat_unique_id == self._thermostat_unique_id:
            self.async_write_ha_state()
