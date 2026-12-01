"""Test doubles shared by the test modules.

The detection resolves its configuration from config entries, so the tests need
the subset of the config-entry registry the integration reads, rather than a
plain dictionary of entries kept in ``hass.data``.
"""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry

from custom_components.vtherm_heating_failure_detection.const import (
    CONF_VTHERM_UNIQUE_ID,
    DOMAIN,
    THERMOSTAT_DOMAIN,
)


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


class FakeEntityRegistryItems(dict):
    """The entity collection of the registry, indexed by config entry.

    Home Assistant indexes this collection by config entry, by device and by
    label, and the module level ``async_entries_for_config_entry`` is a thin
    wrapper over :meth:`get_entries_for_config_entry_id`. Modelling the
    collection rather than the wrapper keeps every lookup of the integration
    exercised against the real Home Assistant function.
    """

    def get_entries_for_config_entry_id(
        self, config_entry_id: str
    ) -> list[FakeEntityEntry]:
        """Return the entities registered by one config entry."""
        return [
            entry for entry in self.values() if entry.config_entry_id == config_entry_id
        ]


class FakeEntityRegistry:
    """The subset of the entity registry the integration reads and repairs.

    The registry is indexed by config entry in Home Assistant, and that index is
    how a thermostat is recognised: a Versatile Thermostat leaves its config
    entry's ``unique_id`` empty and carries its identity on the climate entity it
    registers instead. The double therefore answers that lookup, and a double
    that could not would hide the defect it is meant to catch.
    """

    def __init__(self) -> None:
        self.entities = FakeEntityRegistryItems()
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


class FakeFlowManager:
    """The subset of the flow manager ``ConfigFlow`` helpers query.

    ``async_set_unique_id`` asks for the flows already in progress so it can
    refuse a duplicate. These tests run one flow at a time, so the answer is
    always empty.
    """

    def __init__(self) -> None:
        self.aborted: list[str] = []

    def async_progress_by_handler(
        self,
        handler: str,
        include_uninitialized: bool = False,
        match_context: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        del handler, include_uninitialized, match_context
        return []

    def async_abort(self, flow_id: str) -> dict[str, Any]:
        self.aborted.append(flow_id)
        return {}


class FakeConfigEntries:
    """The subset of the config-entry registry the integration reads."""

    def __init__(self) -> None:
        self.entries: list[ConfigEntry] = []
        self.reloaded: list[str] = []
        self.removed: list[str] = []
        self.flow = FakeFlowManager()

    def async_entries(self, domain: str | None = None) -> list[ConfigEntry]:
        if domain is None:
            return list(self.entries)
        return [entry for entry in self.entries if entry.domain == domain]

    def async_entry_for_domain_unique_id(
        self, domain: str, unique_id: str
    ) -> ConfigEntry | None:
        for entry in self.entries:
            if entry.domain == domain and entry.unique_id == unique_id:
                return entry
        return None

    def async_get_entry(self, entry_id: str) -> ConfigEntry | None:
        for entry in self.entries:
            if entry.entry_id == entry_id:
                return entry
        return None

    async def async_add(self, entry: ConfigEntry) -> None:
        self.entries.append(entry)

    async def async_remove(self, entry_id: str) -> None:
        self.removed.append(entry_id)
        self.entries = [entry for entry in self.entries if entry.entry_id != entry_id]

    async def async_reload(self, entry_id: str) -> None:
        self.reloaded.append(entry_id)

    def async_update_entry(self, entry: ConfigEntry, **kwargs: Any) -> None:
        for key, value in kwargs.items():
            object.__setattr__(entry, key, value)

    def add_plugin_entry(
        self,
        *,
        data: dict[str, Any] | None = None,
        target: str | None = None,
        unique_id: str | None = None,
        title: str = "entry",
    ) -> ConfigEntry:
        """Add a config entry of the plugin, global or dedicated."""
        entry = ConfigEntry(
            domain=DOMAIN,
            data={
                **({CONF_VTHERM_UNIQUE_ID: target} if target else {}),
                **(data or {}),
            },
            options={},
            title=title,
            unique_id=unique_id or (f"{DOMAIN}-{target}" if target else DOMAIN),
            source="user",
            minor_version=1,
            version=1,
            discovery_keys={},
            subentries_data=None,
        )
        self.entries.append(entry)
        return entry

    def add_thermostat_entry(
        self, unique_id: str, config_entry_unique_id: str | None = None
    ) -> ConfigEntry:
        """Add the config entry of a Versatile Thermostat.

        A real VTherm leaves ``ConfigEntry.unique_id`` empty: the identity of a
        thermostat is the ``unique_id`` of the climate entity it registers, and
        that value is the ``entry_id`` of its config entry. The double mirrors
        that exactly, because a double that fills ``unique_id`` would let code
        reading it pass here and fail on a real installation.

        Args:
            unique_id: The thermostat identity, carried as the entry ID.
            config_entry_unique_id: Set only to cover a thermostat that does
                fill ``unique_id``; left empty by every real VTherm.
        """
        entry = ConfigEntry(
            domain=THERMOSTAT_DOMAIN,
            data={},
            options={},
            title=unique_id,
            entry_id=unique_id,
            unique_id=config_entry_unique_id,
            source="user",
            minor_version=1,
            version=1,
            discovery_keys={},
            subentries_data=None,
        )
        self.entries.append(entry)
        return entry


class FakeStates:
    """The subset of the state machine the integration reads."""

    def __init__(self) -> None:
        self._states: dict[str, Any] = {}

    def get(self, entity_id: str) -> Any:
        return self._states.get(entity_id)

    def set(self, entity_id: str, state: Any) -> None:
        self._states[entity_id] = state


class FakeConfig:
    """The subset of the Home Assistant core config the integration reads."""

    def __init__(self, components: list[str] | None = None) -> None:
        self.components = set(components or [])


class FakeHass:
    """Minimal Home Assistant runtime required by the integration modules."""

    def __init__(self) -> None:
        self.data: dict = {}
        self.config_entries = FakeConfigEntries()
        self.states = FakeStates()
        self.config = FakeConfig()
        self.entity_registry = FakeEntityRegistry()
        self.pending: list[Any] = []
        self.background: Any = None

    def async_create_background_task(
        self, target: Any, name: str, eager_start: bool = False
    ) -> Any:
        """Capture the coroutine the ``async_response`` decorator schedules.

        A command decorated with ``@async_response`` only schedules its work;
        the test helper :func:`call_command` awaits what was captured, so the
        command runs to completion without a WebSocket server.
        """
        del name, eager_start
        self.pending.append(target)
        return target

    def verify_event_loop_thread(self, method: str) -> None:
        """Match the dispatcher guard provided by Home Assistant."""
        del method


async def call_command(
    hass: Any, handler: Any, msg: dict[str, Any], connection: Any
) -> None:
    """Invoke a WebSocket command and let the ``async_response`` work finish.

    A command decorated with ``@async_response`` only schedules a background
    task, which a test must await to observe the answer the card would receive.
    """
    handler(hass, connection, msg)
    while hass.pending:
        await hass.pending.pop(0)
