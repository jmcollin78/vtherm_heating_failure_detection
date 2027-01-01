"""Set up VTherm heating failure detection."""

from __future__ import annotations

import asyncio
from typing import Any

from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import CoreState, HomeAssistant
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import entity_registry as er
from homeassistant.loader import IntegrationNotFound, async_get_integration
from vtherm_api import VThermAPI
from vtherm_api.log_collector import get_vtherm_logger

from .binary_sensor import async_sensor_registry_entry
from .config_store import (
    async_migrate_dedicated_entries,
    ensure_global_entry,
    entry_data,
    get_global_entry,
    is_global_entry,
    read_legacy_values,
    thermostat_entry,
    thermostat_unique_ids,
)
from .const import (
    CONF_VTHERM_UNIQUE_ID,
    DASHBOARD_DOMAIN,
    DASHBOARD_VERSION,
    DATA_STATIC_PATH_REGISTERED,
    DATA_UI_PLUGIN_REGISTERED,
    DOMAIN,
    PLATFORMS,
    STATIC_URL,
    UI_BUNDLE_NAME,
    WWW_DIR,
)
from .factory import HeatingFailureManagerFactory, register_factory, unregister_factory
from .websocket_api import async_register_commands, async_unregister_commands

_LOGGER = get_vtherm_logger(__name__)


async def _async_manifest_version(hass: HomeAssistant) -> str:
    """Return the integration version for cache-busting the UI module URL.

    The version is read from the manifest Home Assistant has already loaded and
    cached, never from disk: reading a file is a blocking operation, and doing it
    in the event loop is reported by Home Assistant as a fault. The loader is
    asked through its asynchronous API, which returns the cached manifest
    without touching the filesystem.
    """
    try:
        integration = await async_get_integration(hass, DOMAIN)
    except IntegrationNotFound:
        _LOGGER.debug("%s - integration not found in the loader", DOMAIN)
        return "0"
    version = integration.version
    return str(version) if version is not None else "0"


def _dashboard_is_loaded(hass: HomeAssistant) -> bool:
    """Whether the Versatile Thermostat dashboard is loaded in this instance."""
    return DASHBOARD_DOMAIN in hass.config.components


async def _async_register_ui_plugin(hass: HomeAssistant) -> None:
    """Serve and declare the UI module, only when the dashboard is loaded.

    The dashboard is an optional companion, never a requirement: when it is
    absent nothing is served, nothing is declared, and no error nor warning is
    logged. A dashboard installed later is picked up on the next reload of this
    integration.
    """
    if not _dashboard_is_loaded(hass):
        return

    data = hass.data.setdefault(DOMAIN, {})
    if data.get(DATA_UI_PLUGIN_REGISTERED) is True:
        return

    if data.get(DATA_STATIC_PATH_REGISTERED) is not True:
        try:
            await hass.http.async_register_static_paths(
                [StaticPathConfig(STATIC_URL, str(WWW_DIR), cache_headers=False)]
            )
        except RuntimeError:
            # The path is already served: a reload of an entry must not fail here.
            _LOGGER.debug("%s - static path %s already registered", DOMAIN, STATIC_URL)
        data[DATA_STATIC_PATH_REGISTERED] = True

    api = VThermAPI.get_vtherm_api(hass)
    if api is None:
        return
    version = await _async_manifest_version(hass)
    api.register_ui_plugin(
        DOMAIN,
        f"{STATIC_URL}/{UI_BUNDLE_NAME}?v={version}",
        DASHBOARD_VERSION,
    )
    data[DATA_UI_PLUGIN_REGISTERED] = True


def _async_unregister_ui_plugin(hass: HomeAssistant) -> None:
    """Withdraw the UI declaration, so a reloaded integration declares it again."""
    data = hass.data.setdefault(DOMAIN, {})
    if data.pop(DATA_UI_PLUGIN_REGISTERED, None) is None:
        return
    api = VThermAPI.get_vtherm_api(hass)
    if api is not None:
        api.unregister_ui_plugin(DOMAIN)


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    """Register the factory as soon as Home Assistant loads the integration."""
    del config
    register_factory(hass, HeatingFailureManagerFactory(hass))
    async_register_commands(hass)
    await _async_register_ui_plugin(hass)
    return True


async def _reload_thermostats(
    hass: HomeAssistant,
    source_entry: ConfigEntry | None = None,
) -> None:
    """Reload only thermostats affected by a global or dedicated entry.

    A dedicated entry concerns exactly one thermostat. The global entry concerns
    every thermostat it covers, which is every thermostat without a dedicated
    entry: those are the only ones whose values it changes.
    """
    target = None
    if source_entry is not None and not is_global_entry(source_entry):
        target = entry_data(source_entry).get(CONF_VTHERM_UNIQUE_ID)

    covered = {
        entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
        for entry in hass.config_entries.async_entries(DOMAIN)
        if entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
    }
    tasks = []
    for identity in thermostat_unique_ids(hass):
        if target is not None:
            if identity != target:
                continue
        elif source_entry is not None and identity in covered:
            continue
        entry_of_thermostat = thermostat_entry(hass, identity)
        if entry_of_thermostat is None:
            continue
        tasks.append(hass.config_entries.async_reload(entry_of_thermostat.entry_id))
    if tasks:
        await asyncio.gather(*tasks)


async def reload_thermostat(
    hass: HomeAssistant,
    vtherm_uid: str | None = None,
) -> bool:
    """Reload one thermostat, or every thermostat the global entry covers.

    Args:
        hass: The Home Assistant instance.
        vtherm_uid: The thermostat to reload, ``None`` for the global scope,
            which concerns every thermostat without a dedicated entry.

    Returns:
        True when at least one thermostat was reloaded.
    """
    if vtherm_uid is not None:
        entry_of_thermostat = thermostat_entry(hass, vtherm_uid)
        if entry_of_thermostat is not None:
            await hass.config_entries.async_reload(entry_of_thermostat.entry_id)
            return True
        _LOGGER.debug(
            "%s - no thermostat entry matches %s, nothing to reload",
            DOMAIN,
            vtherm_uid,
        )
        return False

    covered = {
        entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
        for entry in hass.config_entries.async_entries(DOMAIN)
        if entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
    }
    tasks = []
    for identity in thermostat_unique_ids(hass):
        if identity in covered:
            continue
        entry_of_thermostat = thermostat_entry(hass, identity)
        if entry_of_thermostat is not None:
            tasks.append(hass.config_entries.async_reload(entry_of_thermostat.entry_id))
    if tasks:
        await asyncio.gather(*tasks)
    return bool(tasks)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up one global or thermostat-specific configuration entry.

    The order matters: the global entry is created first, then the dedicated
    entries of the previous model are completed, and only then is the factory
    registered. A manager therefore never resolves a configuration the
    migration has not finished completing.
    """
    domain_data = hass.data.setdefault(DOMAIN, {})
    domain_data.setdefault("entries", {})
    domain_data["entries"][entry.entry_id] = entry_data(entry)

    await ensure_global_entry(hass)
    await async_migrate_dedicated_entries(
        hass, lambda vtherm_uid: read_legacy_values(hass, vtherm_uid)
    )

    target = entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
    if target:
        global_entry = get_global_entry(hass)
        if global_entry is not None and global_entry.state is ConfigEntryState.LOADED:
            sensor = async_sensor_registry_entry(hass, target)
            # The live instance still belongs to the global platform. Unload it
            # before publishing this entry's instance; changing the registry
            # owner alone does not move a live entity to another platform.
            if (
                sensor is not None
                and sensor.config_entry_id == global_entry.entry_id
                and not await hass.config_entries.async_reload(global_entry.entry_id)
            ):
                raise ConfigEntryNotReady("Could not reload global sensor coverage")

    register_factory(hass, HeatingFailureManagerFactory(hass))
    async_register_commands(hass)
    await _async_register_ui_plugin(hass)
    entry.async_on_unload(entry.add_update_listener(_async_update_options))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    if hass.state == CoreState.running:
        await _reload_thermostats(hass, entry)
    return True


async def _async_update_options(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload thermostats after plugin options change."""
    hass.data[DOMAIN]["entries"][entry.entry_id] = entry_data(entry)
    await _reload_thermostats(hass, entry)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a configuration entry and remove the factory when unused."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if not unloaded:
        return False

    domain_data = hass.data[DOMAIN]
    domain_data["entries"].pop(entry.entry_id, None)
    if not domain_data["entries"]:
        unregister_factory(hass)
        async_unregister_commands(hass)
        _async_unregister_ui_plugin(hass)
        hass.data.pop(DOMAIN, None)
    await _reload_thermostats(hass, entry)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Return a removed dedicated entry's sensor to the global entry."""
    target = entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
    if not target:
        return
    global_entry = get_global_entry(hass)
    if global_entry is None:
        return

    # HA calls this after unloading/removing the config entry, but before it
    # clears the registry rows still owned by that entry.
    sensor = async_sensor_registry_entry(hass, target)
    if sensor is not None and sensor.config_entry_id == entry.entry_id:
        er.async_get(hass).async_update_entity(
            sensor.entity_id, config_entry_id=global_entry.entry_id
        )
    if global_entry.state is ConfigEntryState.LOADED:
        hass.config_entries.async_schedule_reload(global_entry.entry_id)


async def async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload an updated configuration entry."""
    await hass.config_entries.async_reload(entry.entry_id)
