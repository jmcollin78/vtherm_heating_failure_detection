"""Reading and writing the effective configuration of the plugin.

The integration has two write paths for the same configuration:

- the Home Assistant options form, which edits one config entry at a time;
- the dashboard cards, which cannot persist a third-party configuration and
  therefore send a batch of values through the WebSocket commands of
  :mod:`websocket_api`.

This module is the single place that knows how a thermostat resolves its
effective values, where those values come from, and how a batch is validated.
It reads and writes the config entries, so both write paths end in the storage
the detection already reads, and the bounds it validates against come from
:data:`const.CONFIG_FIELDS`, which the options form also consumes.

Semantics: a dedicated entry is complete and replaces the global entry
entirely. There is no partial inheritance between the two.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers import entity_registry as er
from vtherm_api.log_collector import get_vtherm_logger

from .const import (
    CONF_ACTIVATION_TEMPLATE,
    CONF_COOLING_PERCENT_THRESHOLD,
    CONF_DELAY_MINUTES,
    CONF_ENABLED,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    CONF_VTHERM_UNIQUE_ID,
    CONFIG_FIELD_BY_KEY,
    CONFIG_KEYS,
    DEFAULT_CONFIG,
    DOMAIN,
    ERR_INVALID_TYPE,
    ERR_NO_GLOBAL_ENTRY,
    ERR_OUT_OF_RANGE,
    ERR_UNKNOWN_FIELD,
    SCOPE_DEDICATED,
    SCOPE_GLOBAL,
    THERMOSTAT_DOMAIN,
)

_LOGGER = get_vtherm_logger(__name__)

#: Title template of a dedicated entry, built from the thermostat name.
DEDICATED_TITLE = "Heating failure — {name}"

#: Title of the global defaults entry, unchanged from the historical one.
GLOBAL_TITLE = "Heating failure defaults"


@dataclass(frozen=True, slots=True)
class EffectiveConfig:
    """The values a thermostat runs with, and where they come from.

    Attributes:
        values: The effective values, defaults filled in.
        scope: :data:`const.SCOPE_DEDICATED` when a dedicated entry owns the
            values, :data:`const.SCOPE_GLOBAL` otherwise.
        entry_id: The id of the entry that owns the values, or ``None`` when no
            entry exists at all and the values are the schema defaults.
    """

    values: dict[str, Any]
    scope: str
    entry_id: str | None

    @property
    def has_entry(self) -> bool:
        """Whether a config entry owns the values."""
        return self.entry_id is not None


class ConfigStoreError(Exception):
    """A refused operation, carrying a stable code the frontend translates.

    The code is one of the ``ERR_*`` constants of :mod:`const`. The message is
    English, for the logs and the WebSocket error message; the cards translate
    the code into the language of the dashboard.
    """

    def __init__(self, code: str, message: str, *, name: str | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.name = name


# ---------------------------------------------------------------------------
# Entry lookup
# ---------------------------------------------------------------------------


def is_global_entry(entry: ConfigEntry) -> bool:
    """Return True for the installation-wide defaults entry."""
    return entry.unique_id == DOMAIN and not entry_data(entry).get(
        CONF_VTHERM_UNIQUE_ID
    )


async def ensure_global_entry(hass: Any) -> ConfigEntry:
    """Return the global entry, creating it with the schema defaults if absent.

    The global entry is the fallback every non-personalised thermostat reads, so
    it must exist as soon as the plugin is set up: without it, "return to the
    global values" would remove a thermostat's coverage rather than restore it.
    An entry that already exists is returned untouched, never merged into.
    """
    existing = get_global_entry(hass)
    if existing is not None:
        return existing

    entry = ConfigEntry(
        domain=DOMAIN,
        data=build_entry_data(_complete_defaults(), None),
        options={},
        title=GLOBAL_TITLE,
        unique_id=DOMAIN,
        source="user",
        minor_version=1,
        version=1,
        discovery_keys={},
        subentries_data=None,
    )
    await hass.config_entries.async_add(entry)
    _LOGGER.debug("%s - global defaults entry created", DOMAIN)
    return entry


def entry_data(entry: ConfigEntry) -> dict[str, Any]:
    """Return the values an entry holds, options taking precedence over data."""
    return dict(entry.options or entry.data)


def _find_entries(
    hass: Any, vtherm_uid: str | None
) -> tuple[ConfigEntry | None, ConfigEntry | None]:
    """Return the global entry and the entry dedicated to ``vtherm_uid``."""
    global_entry: ConfigEntry | None = None
    dedicated_entry: ConfigEntry | None = None
    for entry in hass.config_entries.async_entries(DOMAIN):
        target = entry_data(entry).get(CONF_VTHERM_UNIQUE_ID)
        if is_global_entry(entry):
            global_entry = entry
        elif vtherm_uid is not None and target == vtherm_uid:
            dedicated_entry = entry
    return global_entry, dedicated_entry


def get_global_entry(hass: Any) -> ConfigEntry | None:
    """Return the installation-wide defaults entry, when it exists."""
    global_entry, _ = _find_entries(hass, None)
    return global_entry


def get_dedicated_entry(hass: Any, vtherm_uid: str) -> ConfigEntry | None:
    """Return the entry dedicated to one thermostat, when it exists."""
    _, dedicated_entry = _find_entries(hass, vtherm_uid)
    return dedicated_entry


# ---------------------------------------------------------------------------
# Thermostat identity
# ---------------------------------------------------------------------------
#
# A Versatile Thermostat does not set ``ConfigEntry.unique_id``: its identity is
# the ``unique_id`` of the ``climate`` entity it registers, and that value equals
# the ``entry_id`` of the config entry owning it. Reading ``ConfigEntry.unique_id``
# therefore finds nothing, which left the sensor platform with no thermostat to
# watch and the reload helpers with nothing to reload. The two functions below
# read the identity from where it actually lives, and every consumer goes
# through them.


def thermostat_unique_ids(hass: Any) -> list[str]:
    """Return the identity of every Versatile Thermostat known to Home Assistant.

    The entity registry is indexed by config entry, so this is one lookup per
    thermostat rather than a scan of every registered entity. Disabled
    thermostats are included: their sensor is created and stays inert until the
    thermostat is enabled again, which is more useful than a sensor that appears
    only after a reload.

    The order is the config entries' order, and a thermostat registering more
    than one climate entity is reported once.
    """
    registry = er.async_get(hass)
    identities: list[str] = []
    for vtherm_config_entry in hass.config_entries.async_entries(THERMOSTAT_DOMAIN):
        for registry_entry in er.async_entries_for_config_entry(
            registry, vtherm_config_entry.entry_id
        ):
            if (
                registry_entry.domain == "climate"
                and registry_entry.platform == THERMOSTAT_DOMAIN
                and registry_entry.unique_id
                and registry_entry.unique_id not in identities
            ):
                identities.append(registry_entry.unique_id)
    return identities


def thermostat_entry(hass: Any, vtherm_uid: str) -> ConfigEntry | None:
    """Return the config entry of one thermostat, from its identity.

    The identity is the climate entity's ``unique_id``, which equals the entry
    id. The ``unique_id`` field is also accepted, so a thermostat that one day
    fills it keeps being recognised instead of silently falling out of scope.
    """
    entries = hass.config_entries.async_entries(THERMOSTAT_DOMAIN)
    for entry in entries:
        if entry.entry_id == vtherm_uid or entry.unique_id == vtherm_uid:
            return entry
    return None


def _declared_values(entry: ConfigEntry) -> dict[str, Any]:
    """Return only the settings an entry holds, without its target metadata."""
    return {
        key: value
        for key, value in entry_data(entry).items()
        if key in CONFIG_FIELD_BY_KEY
    }


def resolve_effective(hass: Any, vtherm_uid: str | None) -> EffectiveConfig:
    """Resolve the effective values of a thermostat and their provenance.

    The resolution is a selection, not a merge: the dedicated entry when it
    exists, the global entry otherwise, the schema defaults when neither
    exists. The result is never empty, so a card can always draw the values the
    detection would use.
    """
    values: dict[str, Any] = dict(DEFAULT_CONFIG)
    scope = SCOPE_GLOBAL
    entry_id: str | None = None

    global_entry, dedicated_entry = _find_entries(hass, vtherm_uid)
    selected = dedicated_entry or global_entry
    if selected is not None:
        values.update(_declared_values(selected))
        entry_id = selected.entry_id
        scope = SCOPE_DEDICATED if dedicated_entry is not None else SCOPE_GLOBAL

    return EffectiveConfig(values=values, scope=scope, entry_id=entry_id)


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------


def validate_values(changes: dict[str, Any]) -> dict[str, str]:
    """Validate a batch of values against the shared field table.

    Every faulty field is reported, not just the first one: the card shows the
    error at the faulty field, so a batch with two bad values must name both.

    Args:
        changes: The values to validate, by config key.

    Returns:
        An error code by config key, empty when every value is accepted.
    """
    errors: dict[str, str] = {}
    for key, value in changes.items():
        field = CONFIG_FIELD_BY_KEY.get(key)
        if field is None:
            errors[key] = ERR_UNKNOWN_FIELD
            continue
        if not _value_matches_field(field, value):
            errors[key] = ERR_INVALID_TYPE
            continue
        if field.numeric:
            assert field.min is not None and field.max is not None
            if isinstance(value, bool) or not field.min <= float(value) <= field.max:
                errors[key] = ERR_OUT_OF_RANGE
        elif field.options and value not in field.options:
            errors[key] = ERR_OUT_OF_RANGE
    return errors


def _value_matches_field(field: Any, value: Any) -> bool:
    """Return True when ``value`` has the type the field holds."""
    if field.kind == "boolean":
        return isinstance(value, bool)
    if field.kind in ("number", "integer"):
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if field.kind == "text":
        return isinstance(value, str)
    if field.kind == "template":
        return isinstance(value, str)
    return True


# ---------------------------------------------------------------------------
# Writes
# ---------------------------------------------------------------------------


def build_entry_data(values: dict[str, Any], vtherm_uid: str | None) -> dict[str, Any]:
    """Build the data of an entry from resolved values.

    Only the declared settings are copied, so a stray key read from an older
    entry cannot be carried into a new one. The target unique id is added for a
    dedicated entry and omitted for the global entry.
    """
    data: dict[str, Any] = {key: values[key] for key in CONFIG_KEYS if key in values}
    if vtherm_uid is not None:
        data[CONF_VTHERM_UNIQUE_ID] = vtherm_uid
    return data


def apply_values(hass: Any, entry: ConfigEntry, changes: dict[str, Any]) -> None:
    """Write a validated batch into an entry's data.

    The write goes into ``data`` and clears ``options``, which keeps the
    ``options or data`` read the detection performs coherent: leaving a stale
    ``options`` mapping would hide the new values.
    """
    new_data = {**entry.data, **changes}
    hass.config_entries.async_update_entry(entry, data=new_data, options={})


def make_dedicated_entry(hass: Any, vtherm_uid: str, title: str) -> ConfigEntry:
    """Build a dedicated entry seeded with the current effective values.

    The entry is built here and added by the caller, so the caller controls when
    the thermostat reloads. The global entry must exist: without it there is
    nothing to personalise, and creating an empty entry would silently change
    the detection of an installation that never configured one.

    Raises:
        ConfigStoreError: ``no_global_entry`` when the global entry is absent.
    """
    if get_global_entry(hass) is None:
        raise ConfigStoreError(
            ERR_NO_GLOBAL_ENTRY,
            "Cannot create a dedicated entry without a global defaults entry",
        )

    effective = resolve_effective(hass, vtherm_uid)
    return ConfigEntry(
        domain=DOMAIN,
        data=build_entry_data(effective.values, vtherm_uid),
        options={},
        title=DEDICATED_TITLE.format(name=title),
        unique_id=f"{DOMAIN}-{vtherm_uid}",
        source="user",
        minor_version=1,
        version=1,
        discovery_keys={},
        subentries_data=None,
    )


async def async_create_dedicated_entry(
    hass: Any, vtherm_uid: str, title: str
) -> ConfigEntry:
    """Create and add the dedicated entry of a thermostat.

    The entry is seeded with the current effective values, so that the first
    detection cycle after the switch produces the same behaviour as the last
    cycle before it: personalising a thermostat must not change how it runs
    until the user edits a value.

    Raises:
        ConfigStoreError: ``no_global_entry`` when the global entry is absent.
    """
    existing = get_dedicated_entry(hass, vtherm_uid)
    if existing is not None:
        return existing

    entry = make_dedicated_entry(hass, vtherm_uid, title)
    await hass.config_entries.async_add(entry)
    _LOGGER.debug("%s - dedicated entry created for %s", DOMAIN, vtherm_uid)
    return entry


async def async_remove_dedicated_entry(hass: Any, vtherm_uid: str) -> bool:
    """Remove the dedicated entry of a thermostat, returning to the global one.

    Returns:
        True when an entry was removed, False when the thermostat had none.
    """
    entry = get_dedicated_entry(hass, vtherm_uid)
    if entry is None:
        return False
    await hass.config_entries.async_remove(entry.entry_id)
    _LOGGER.debug("%s - dedicated entry removed for %s", DOMAIN, vtherm_uid)
    return True


def _complete_defaults() -> dict[str, Any]:
    """The schema defaults, with the empty template a form produces."""
    values: dict[str, Any] = dict(DEFAULT_CONFIG)
    values[CONF_ACTIVATION_TEMPLATE] = ""
    return values


# ---------------------------------------------------------------------------
# One-shot completion of the dedicated entries written by the old model
# ---------------------------------------------------------------------------
#
# The old resolution merged four sources: the schema defaults, the historical
# Versatile Thermostat settings, the global entry, then the per-thermostat
# overrides. A dedicated entry was therefore a *difference* laid over the
# others, and could omit most of its keys.
#
# The new resolution selects a single source, so a dedicated entry must be
# complete. The pass below completes the existing entries once, using the values
# the old model produced for each thermostat, and writes the complete set. It is
# idempotent: an entry that already declares every key is never rewritten.
#
# The values the old model inherited from the core are read from the states the
# thermostats still publish, not from the core configuration: the core no longer
# holds them, and the plugin must not depend on them. When they are gone, the
# completion falls back to the global entry and the schema defaults, and says so
# in the log.

#: Published attribute name -> plugin key, as the published attributes name the
#: values the old model inherited from the core. Read once, here, and nowhere
#: else: these names describe a published state, not a setting of the plugin.
LEGACY_ATTRIBUTE_KEYS: dict[str, str] = {
    "heating_failure_threshold": CONF_HEATING_PERCENT_THRESHOLD,
    "cooling_failure_threshold": CONF_COOLING_PERCENT_THRESHOLD,
    "detection_delay_min": CONF_DELAY_MINUTES,
    "temperature_change_tolerance": CONF_TEMPERATURE_DELTA,
    "failure_detection_enable_template": CONF_ACTIVATION_TEMPLATE,
}

#: The keys a complete entry declares.
REQUIRED_KEYS: tuple[str, ...] = tuple(CONFIG_FIELD_BY_KEY)

#: Reads the values the old model inherited from the core, for one thermostat.
LegacyValuesReader = Callable[[str], dict[str, Any] | None]


def is_complete(entry: ConfigEntry) -> bool:
    """Whether an entry already declares every key the new model requires."""
    declared = entry_data(entry)
    return all(key in declared for key in REQUIRED_KEYS)


def _completed_values(
    hass: Any,
    entry: ConfigEntry,
    legacy_values_for: LegacyValuesReader | None,
) -> dict[str, Any]:
    """Rebuild the values the old model produced for a dedicated entry.

    The reconstruction follows the precedence of the old model, so that the
    thermostat keeps behaving exactly as it did: defaults, then the historical
    core values, then the global entry, then the values the dedicated entry
    itself declared.
    """
    vtherm_uid = entry_data(entry).get(CONF_VTHERM_UNIQUE_ID) or ""
    values = _complete_defaults()

    inherited = legacy_values_for(vtherm_uid) if legacy_values_for else None
    if inherited:
        values.update(
            {
                key: value
                for key, value in inherited.items()
                if key in CONFIG_FIELD_BY_KEY
            }
        )
    elif legacy_values_for is not None:
        _LOGGER.warning(
            "%s - historical settings of %s are no longer readable; "
            "completing its dedicated entry from the global entry and the defaults",
            DOMAIN,
            vtherm_uid,
        )

    global_entry = get_global_entry(hass)
    if global_entry is not None and global_entry.entry_id != entry.entry_id:
        values.update(_declared_values(global_entry))

    values.update(_declared_values(entry))
    # The completion writes the settings; the target of the entry is not a
    # setting, so it is carried over explicitly rather than lost with the rest.
    values[CONF_VTHERM_UNIQUE_ID] = vtherm_uid
    return values


def read_legacy_values(hass: Any, vtherm_uid: str) -> dict[str, Any] | None:
    """Read the historical values a thermostat still publishes.

    The old model could inherit its thresholds from the core. Those settings are
    gone from the core, but a thermostat that ran the old model still publishes
    them until it is reloaded, which is the window this pass runs in. A
    thermostat that publishes nothing returns ``None``, and the caller falls
    back to the defaults.
    """
    registry = er.async_get(hass)
    entity_id = registry.async_get_entity_id("climate", THERMOSTAT_DOMAIN, vtherm_uid)
    if entity_id is None:
        return None
    state = hass.states.get(entity_id)
    if state is None:
        return None

    attributes = state.attributes
    nested = attributes.get("heating_failure_detection_manager")
    source: dict[str, Any] = nested if isinstance(nested, dict) else attributes

    inherited = {
        plugin_key: source[attribute]
        for attribute, plugin_key in LEGACY_ATTRIBUTE_KEYS.items()
        if attribute in source
    }
    if not inherited:
        return None
    inherited.setdefault(CONF_ENABLED, True)
    return inherited


async def async_migrate_dedicated_entries(
    hass: Any,
    legacy_values_for: LegacyValuesReader | None = None,
) -> int:
    """Complete every partial dedicated entry, returning how many changed.

    A failure on one entry leaves that entry untouched and is logged, so a
    single unreadable entry cannot prevent the plugin from loading.
    """
    migrated = 0
    for entry in hass.config_entries.async_entries(DOMAIN):
        if is_global_entry(entry) or is_complete(entry):
            continue
        try:
            values = _completed_values(hass, entry, legacy_values_for)
            hass.config_entries.async_update_entry(entry, data=values, options={})
        except Exception as err:  # pylint: disable=broad-except
            _LOGGER.error(
                "%s - could not migrate the dedicated entry %s: %s",
                DOMAIN,
                entry.entry_id,
                err,
            )
            continue
        migrated += 1
        _LOGGER.info(
            "%s - dedicated entry %s completed with the values it already applied",
            DOMAIN,
            entry.entry_id,
        )
    return migrated
