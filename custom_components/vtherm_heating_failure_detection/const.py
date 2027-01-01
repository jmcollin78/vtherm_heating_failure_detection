"""Constants for the VTherm heating failure detection integration."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

DOMAIN = "vtherm_heating_failure_detection"
MANAGER_NAME = "heating_failure_detection"
MANAGER_ATTRIBUTES_KEY = "heating_failure_detection_manager"
SIGNAL_MANAGER_UPDATED = f"{DOMAIN}_manager_updated"

CONF_VTHERM_UNIQUE_ID = "vtherm_unique_id"
CONF_ENABLED = "enabled"
CONF_HEATING_PERCENT_THRESHOLD = "heating_percent_threshold"
CONF_COOLING_PERCENT_THRESHOLD = "cooling_percent_threshold"
CONF_TEMPERATURE_DELTA = "temperature_delta"
CONF_DELAY_MINUTES = "delay_minutes"
CONF_ACTIVATION_TEMPLATE = "activation_template"

DEFAULT_ENABLED = True
DEFAULT_HEATING_PERCENT_THRESHOLD = 0.9
DEFAULT_COOLING_PERCENT_THRESHOLD = 0.0
DEFAULT_TEMPERATURE_DELTA = 0.5
DEFAULT_DELAY_MINUTES = 15

EVENT_TYPE = "versatile_thermostat_heating_failure_event"
FAILURE_TYPE_HEATING = "heating"
FAILURE_TYPE_COOLING = "cooling"

PLATFORMS = ["binary_sensor"]

#: The plugin settings, in display order.
CONFIG_KEYS: tuple[str, ...] = (
    CONF_ENABLED,
    CONF_HEATING_PERCENT_THRESHOLD,
    CONF_COOLING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA,
    CONF_DELAY_MINUTES,
    CONF_ACTIVATION_TEMPLATE,
)

#: The schema defaults, one per setting that has one. ``activation_template``
#: has none: it is absent by default, which means "no restriction by template".
DEFAULT_CONFIG: dict[str, Any] = {
    CONF_ENABLED: DEFAULT_ENABLED,
    CONF_HEATING_PERCENT_THRESHOLD: DEFAULT_HEATING_PERCENT_THRESHOLD,
    CONF_COOLING_PERCENT_THRESHOLD: DEFAULT_COOLING_PERCENT_THRESHOLD,
    CONF_TEMPERATURE_DELTA: DEFAULT_TEMPERATURE_DELTA,
    CONF_DELAY_MINUTES: DEFAULT_DELAY_MINUTES,
}


# ---------------------------------------------------------------------------
# Shared field table
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class ConfigField:
    """One setting of the plugin, described once for every write path.

    The options form of ``config_flow.py`` and the validation of the WebSocket
    commands both read this table, so a value accepted by the dashboard card is
    also accepted by the form, and the reverse. The card draws its controls from
    the same description, which is why the bounds, the step and the unit live
    here rather than in the frontend.
    """

    #: Key of the value in the config entry data.
    key: str
    #: Kind of control: ``number``, ``integer``, ``boolean``, ``text`` or
    #: ``template`` for a Jinja template.
    kind: str
    #: Smallest accepted value, for a numeric field.
    min: float | None = None
    #: Largest accepted value, for a numeric field.
    max: float | None = None
    #: Input step, for a numeric field.
    step: float | None = None
    #: Unit shown after a numeric value.
    unit: str | None = None
    #: Allowed values of an enumerated field.
    options: tuple[str, ...] = ()
    #: Text shown in an empty control, as a hint of what the field accepts.
    #: An example is worth more than a sentence for a template: the user sees
    #: what a valid answer looks like before typing one.
    placeholder: str | None = None

    @property
    def numeric(self) -> bool:
        """Whether the field holds a number."""
        return self.kind in ("number", "integer")


#: The config fields, in display order. One entry per config key, shared by the
#: options form and by the validation of the WebSocket commands.
CONFIG_FIELDS: tuple[ConfigField, ...] = (
    ConfigField(CONF_ENABLED, "boolean"),
    ConfigField(CONF_HEATING_PERCENT_THRESHOLD, "number", 0.0, 1.0, 0.01),
    ConfigField(CONF_COOLING_PERCENT_THRESHOLD, "number", 0.0, 1.0, 0.01),
    ConfigField(CONF_TEMPERATURE_DELTA, "number", 0.0, 5.0, 0.01, "°C"),
    ConfigField(CONF_DELAY_MINUTES, "integer", 1.0, 1440.0, 1.0, "min"),
    # A template is drawn as a template field, not as a plain text: it is a
    # Jinja expression, and Home Assistant's editor gives it syntax
    # highlighting, entity completion and a preview. The placeholder is the
    # smallest template that is always true, so an empty field still shows what
    # the box expects.
    ConfigField(CONF_ACTIVATION_TEMPLATE, "template", placeholder="{{ True }}"),
)

#: The config fields by key.
CONFIG_FIELD_BY_KEY: dict[str, ConfigField] = {
    field.key: field for field in CONFIG_FIELDS
}


# ---------------------------------------------------------------------------
# Scope, error codes and WebSocket commands
# ---------------------------------------------------------------------------

#: Scope values reported by the read command and accepted by the scope command.
SCOPE_GLOBAL = "global"
SCOPE_DEDICATED = "dedicated"

#: Error code returned in the per-field error map of the save command.
ERR_OUT_OF_RANGE = "out_of_range"
ERR_INVALID_TYPE = "invalid_type"
ERR_UNKNOWN_FIELD = "unknown_field"

#: Error code returned when no config entry owns the values to write.
ERR_NO_CONFIG_ENTRY = "no_config_entry"

#: Error code returned when a dedicated entry is requested without a global one.
ERR_NO_GLOBAL_ENTRY = "no_global_entry"

#: Read the effective values of a card and where they come from.
WS_GET_CONFIG = f"{DOMAIN}/config/get"

#: Write a batch of values to the entry that owns them.
WS_SAVE_CONFIG = f"{DOMAIN}/config/save"

#: Switch a thermostat between the global entry and a dedicated entry.
WS_SET_SCOPE = f"{DOMAIN}/config/scope"


# ---------------------------------------------------------------------------
# VTherm Dashboard integration
# ---------------------------------------------------------------------------

#: Domain of the Versatile Thermostat dashboard integration.
DASHBOARD_DOMAIN = "vtherm_dashboard"

#: Versions of the dashboard this plugin supports. The lower bound carries the
#: ``-0`` pre-release marker so that a beta of the same version is accepted.
DASHBOARD_VERSION = ">=0.5.2-0,<0.6.0"

#: URL under which the built UI module is served.
STATIC_URL = f"/{DOMAIN}_static"

#: Folder where the build in ``ui/`` writes the module served by the dashboard.
WWW_DIR = Path(__file__).parent / "www"

#: File name of the committed bundle, relative to :data:`WWW_DIR`.
UI_BUNDLE_NAME = "vtherm-heating-failure-detection.js"

#: Domain of the thermostat integration whose thermostats the plugin follows.
THERMOSTAT_DOMAIN = "versatile_thermostat"

#: Key in ``hass.data[DOMAIN]`` recording that the dashboard module was declared.
DATA_UI_PLUGIN_REGISTERED = "ui_plugin_registered"

#: Key in ``hass.data[DOMAIN]`` recording that the static bundle route is served.
DATA_STATIC_PATH_REGISTERED = "static_path_registered"
