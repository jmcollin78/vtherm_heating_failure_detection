"""Exercise the sensor lifecycle with Home Assistant's real registries and platform."""

import asyncio
import json
from pathlib import Path
from types import SimpleNamespace

import custom_components
import pytest
from homeassistant import loader
from homeassistant.bootstrap import async_load_base_functionality
from homeassistant.config_entries import ConfigEntries, ConfigEntry, ConfigEntryState
from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send

from custom_components.vtherm_heating_failure_detection.config_store import (
    build_entry_data,
    make_dedicated_entry,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_ACTIVATION_TEMPLATE,
    CONF_DELAY_MINUTES,
    DEFAULT_CONFIG,
    DOMAIN,
    SIGNAL_MANAGER_UPDATED,
    THERMOSTAT_DOMAIN,
)


def _entry(domain, title, *, unique_id=None, data=None) -> ConfigEntry:
    return ConfigEntry(
        domain=domain,
        title=title,
        unique_id=unique_id,
        data=data or {},
        options={},
        source="user",
        minor_version=1,
        version=1,
        discovery_keys={},
        subentries_data=None,
    )


@pytest.fixture
def config_dir(tmp_path, monkeypatch) -> Path:
    config_dir = tmp_path
    components = config_dir / "custom_components"
    stub = components / THERMOSTAT_DOMAIN
    stub.mkdir(parents=True)
    monkeypatch.setattr(
        custom_components, "__path__", [*custom_components.__path__, str(components)]
    )
    # No real thermostats or hardware; keep the rest of the HA lifecycle intact.
    (stub / "manifest.json").write_text(json.dumps({
        "domain": THERMOSTAT_DOMAIN,
        "name": "VTherm stub",
        "version": "1.0",
        "config_flow": True,
    }))
    (stub / "__init__.py").write_text(
        "async def async_setup_entry(hass, entry): return True\n"
        "async def async_unload_entry(hass, entry): return True\n"
    )
    (stub / "config_flow.py").write_text(
        "from homeassistant.config_entries import ConfigFlow\n"
        f"class StubFlow(ConfigFlow, domain={THERMOSTAT_DOMAIN!r}):\n"
        "    VERSION = 1\n"
    )
    return config_dir


async def _start(config_dir: Path) -> HomeAssistant:
    hass = HomeAssistant(str(config_dir))
    hass.config.skip_pip = True
    hass.config_entries = ConfigEntries(hass, {})
    loader.async_setup(hass)
    assert await async_load_base_functionality(hass)
    await hass.async_start()
    return hass


async def _thermostat(hass: HomeAssistant, name: str) -> tuple[str, str]:
    entry = _entry(THERMOSTAT_DOMAIN, name)
    await hass.config_entries.async_add(entry)
    assert entry.state is ConfigEntryState.LOADED
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(THERMOSTAT_DOMAIN, entry.entry_id)},
        name=name,
    )
    er.async_get(hass).async_get_or_create(
        "climate",
        THERMOSTAT_DOMAIN,
        entry.entry_id,
        config_entry=entry,
        device_id=device.id,
        suggested_object_id=name,
    )
    return entry.entry_id, device.id


def _global_entry() -> ConfigEntry:
    return _entry(
        DOMAIN,
        "Defaults",
        unique_id=DOMAIN,
        data=build_entry_data({**DEFAULT_CONFIG, CONF_ACTIVATION_TEMPLATE: ""}, None),
    )


def _sensor(hass: HomeAssistant, thermostat_id: str) -> er.RegistryEntry:
    registry = er.async_get(hass)
    entity_id = registry.async_get_entity_id(
        "binary_sensor", DOMAIN, f"{thermostat_id}_heating_failure_state"
    )
    assert entity_id is not None
    sensor = registry.async_get(entity_id)
    assert sensor is not None
    return sensor


def _assert_active(
    hass: HomeAssistant, sensor: er.RegistryEntry, entry: ConfigEntry, device_id: str
) -> None:
    assert entry.state is ConfigEntryState.LOADED
    assert sensor.config_entry_id == entry.entry_id
    assert sensor.device_id == device_id
    state = hass.states.get(sensor.entity_id)
    assert state is not None
    assert state.state == STATE_OFF
    assert not state.attributes.get("restored")


def test_restored_sensor_is_published_and_reloads_without_duplicates(config_dir, caplog):
    async def run():
        hass = await _start(config_dir)
        try:
            uid, device_id = await _thermostat(hass, "Office")
            entry = _global_entry()
            await hass.config_entries.async_add(entry)
            await hass.async_block_till_done()
            sensor = _sensor(hass, uid)
            _assert_active(hass, sensor, entry, device_id)
            original = er.async_get(hass).async_update_entity(
                sensor.entity_id, new_entity_id="binary_sensor.office_custom"
            )
            await hass.async_block_till_done()
        finally:
            await hass.async_stop(force=True)

        hass = await _start(config_dir)
        try:
            entry = hass.config_entries.async_get_entry(entry.entry_id)
            assert entry is not None
            restored = _sensor(hass, uid)
            assert (restored.id, restored.entity_id) == (original.id, original.entity_id)
            restored.write_unavailable_state(hass)
            assert hass.states.get(original.entity_id).state == STATE_UNAVAILABLE
            assert hass.states.get(original.entity_id).attributes["restored"] is True

            assert await hass.config_entries.async_setup(entry.entry_id)
            await hass.async_block_till_done()
            for attempt in range(3):
                if attempt:
                    assert await hass.config_entries.async_reload(entry.entry_id)
                    await hass.async_block_till_done()
                sensor = _sensor(hass, uid)
                assert (sensor.id, sensor.entity_id) == (original.id, original.entity_id)
                _assert_active(hass, sensor, entry, device_id)
                assert hass.states.async_entity_ids("binary_sensor") == [original.entity_id]

            hass.data[DOMAIN]["managers"] = {uid: SimpleNamespace(is_failure_detected=True)}
            async_dispatcher_send(hass, SIGNAL_MANAGER_UPDATED, uid)
            await hass.async_block_till_done()
            assert hass.states.get(original.entity_id).state == STATE_ON
        finally:
            await hass.async_stop(force=True)

    asyncio.run(run())
    assert "already exists - ignoring" not in caplog.text


def test_dedicated_entry_takes_over_and_returns_sensor_to_global(config_dir, caplog):
    async def run():
        hass = await _start(config_dir)
        try:
            office, office_device = await _thermostat(hass, "Office")
            living, living_device = await _thermostat(hass, "Living")
            global_entry = _global_entry()
            await hass.config_entries.async_add(global_entry)
            await hass.async_block_till_done()
            original = _sensor(hass, office)
            _assert_active(hass, original, global_entry, office_device)
            living_original = _sensor(hass, living)

            dedicated = make_dedicated_entry(hass, office, "Office")
            await hass.config_entries.async_add(dedicated)
            await hass.async_block_till_done()

            def assert_coverage(owner):
                sensor = _sensor(hass, office)
                assert (sensor.id, sensor.entity_id) == (original.id, original.entity_id)
                _assert_active(hass, sensor, owner, office_device)
                living_sensor = _sensor(hass, living)
                assert living_sensor.id == living_original.id
                _assert_active(hass, living_sensor, global_entry, living_device)
                assert set(hass.states.async_entity_ids("binary_sensor")) == {
                    original.entity_id,
                    living_original.entity_id,
                }

            assert_coverage(dedicated)
            # The HA options flow may provide settings but leave the target in data.
            hass.config_entries.async_update_entry(
                dedicated, options={CONF_DELAY_MINUTES: 25}
            )
            for entry in (global_entry, dedicated):
                assert await hass.config_entries.async_reload(entry.entry_id)
                await hass.async_block_till_done()
                assert_coverage(dedicated)

            # Use HA's removal path, which also runs automatic registry cleanup.
            assert (await hass.config_entries.async_remove(dedicated.entry_id)) == {
                "require_restart": False
            }
            await hass.async_block_till_done()
            assert_coverage(global_entry)
        finally:
            await hass.async_stop(force=True)

    asyncio.run(run())
    assert "already exists - ignoring" not in caplog.text


@pytest.mark.parametrize("legacy_active", [False, True])
def test_legacy_sensor_id_is_reused_only_when_inactive(config_dir, legacy_active):
    async def run():
        hass = await _start(config_dir)
        try:
            uid, device_id = await _thermostat(hass, "Office")
            thermostat_entry = hass.config_entries.async_get_entry(uid)
            registry = er.async_get(hass)
            legacy = registry.async_get_or_create(
                "binary_sensor",
                THERMOSTAT_DOMAIN,
                f"{uid}_heating_failure_state",
                config_entry=thermostat_entry,
                device_id=device_id,
                suggested_object_id="office_legacy",
            )
            if legacy_active:
                hass.states.async_set(legacy.entity_id, STATE_OFF)

            entry = _global_entry()
            await hass.config_entries.async_add(entry)
            await hass.async_block_till_done()
            sensor = _sensor(hass, uid)
            _assert_active(hass, sensor, entry, device_id)
            if legacy_active:
                assert sensor.entity_id != legacy.entity_id
                assert registry.async_get(legacy.entity_id) == legacy
            else:
                assert sensor.entity_id == legacy.entity_id
                assert sensor.platform == DOMAIN

            assert await hass.config_entries.async_reload(entry.entry_id)
            await hass.async_block_till_done()
            reloaded = _sensor(hass, uid)
            assert (reloaded.id, reloaded.entity_id) == (sensor.id, sensor.entity_id)
            _assert_active(hass, reloaded, entry, device_id)
        finally:
            await hass.async_stop(force=True)

    asyncio.run(run())