"""Config flow for the heating failure detection plugin."""

from __future__ import annotations

from typing import Any, Self

import voluptuous as vol
from homeassistant.components.climate import DOMAIN as CLIMATE_DOMAIN
from homeassistant.config_entries import ConfigFlow, OptionsFlow
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import selector

from .config_store import (
    GLOBAL_TITLE,
    build_entry_data,
    get_global_entry,
    is_global_entry,
    resolve_effective,
)
from .const import (
    CONF_VTHERM_UNIQUE_ID,
    CONFIG_FIELDS,
    CONFIG_KEYS,
    DEFAULT_CONFIG,
    DOMAIN,
    ConfigField,
)

VT_DOMAIN = "versatile_thermostat"


def _field_selector(field: ConfigField) -> selector.Selector:
    """Return the HA selector drawing one option field.

    The selector is built from :data:`CONFIG_FIELDS`, so the bounds shown by the
    options form are the ones the WebSocket commands validate against.
    """
    if field.kind == "boolean":
        return selector.BooleanSelector()
    if field.kind in ("text", "template"):
        return selector.TemplateSelector()
    return selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=field.min,
            max=field.max,
            step=field.step,
            mode=selector.NumberSelectorMode.BOX,
        )
    )


def _options_schema(defaults: dict[str, Any]) -> vol.Schema:
    """Build the options schema from the shared field table."""
    return vol.Schema(
        {
            vol.Optional(field.key, default=defaults.get(field.key)): _field_selector(
                field
            )
            for field in CONFIG_FIELDS
        }
    )


def _defaults(data: dict[str, Any] | None = None) -> dict[str, Any]:
    """Return the schema defaults, overridden by the given values."""
    defaults = dict(DEFAULT_CONFIG)
    defaults.setdefault("activation_template", "")
    if data:
        defaults.update(
            {key: value for key, value in data.items() if key in CONFIG_KEYS}
        )
    return defaults


def _global_defaults(hass: Any) -> dict[str, Any]:
    """Return the values of the global entry, with schema defaults for the form."""
    return _defaults(resolve_effective(hass, None).values)


class HeatingFailureConfigFlow(ConfigFlow, domain=DOMAIN):
    """Configure global defaults and per-thermostat overrides."""

    VERSION = 1

    def __init__(self) -> None:
        """Initialize the selected VTherm kept between flow steps."""
        super().__init__()
        self._target_entity_id = ""
        self._target_unique_id = ""

    def is_matching(self, other_flow: Self) -> bool:
        """Return whether another flow targets the same configuration entry."""
        return other_flow.unique_id == self.unique_id

    async def async_step_user(self, user_input: dict[str, Any] | None = None):
        """Create the global entry on a fresh install, then personalise.

        Home Assistant only calls ``async_setup_entry`` once an entry exists, so
        the integration cannot create the global entry by itself before the
        first installation: the first flow is what creates it. The form is
        prefilled with the schema defaults, so accepting it is a single
        confirmation, and the flow is a thermostat selection afterwards.
        """
        if get_global_entry(self.hass) is None:
            return await self.async_step_global(user_input)
        return await self.async_step_thermostat(user_input)

    async def async_step_global(self, user_input: dict[str, Any] | None = None):
        """Create the installation-wide defaults entry.

        The title and the unique id are the ones :func:`config_store.ensure_global_entry`
        would use, so a later load recognises this entry as the global one
        instead of creating a second.
        """
        if user_input is not None:
            await self.async_set_unique_id(DOMAIN)
            self._abort_if_unique_id_configured()
            return self.async_create_entry(
                title=GLOBAL_TITLE,
                data=build_entry_data(_defaults(user_input), None),
            )

        return self.async_show_form(
            step_id="global", data_schema=_options_schema(_defaults())
        )

    async def async_step_thermostat(self, user_input: dict[str, Any] | None = None):
        """Select the thermostat to personalise."""
        if user_input is not None:
            entity_id = user_input["target_entity"]
            registry_entry = er.async_get(self.hass).async_get(entity_id)
            if registry_entry is None or not registry_entry.unique_id:
                return self.async_show_form(
                    step_id="thermostat",
                    data_schema=self._target_schema(),
                    errors={"target_entity": "invalid_entity"},
                )
            self._target_entity_id = entity_id
            self._target_unique_id = registry_entry.unique_id
            await self.async_set_unique_id(f"{DOMAIN}-{self._target_unique_id}")
            self._abort_if_unique_id_configured()
            return await self.async_step_thermostat_options()
        return self.async_show_form(
            step_id="thermostat", data_schema=self._target_schema()
        )

    async def async_step_thermostat_options(
        self, user_input: dict[str, Any] | None = None
    ):
        """Create a dedicated entry holding a complete set of values."""
        if get_global_entry(self.hass) is None:
            return self.async_abort(reason="no_global_entry")

        if user_input is not None:
            # A dedicated entry is complete: the form prefill is the global
            # entry, so a key the form omitted keeps the global value rather
            # than silently falling back to the schema default.
            data = build_entry_data(
                _defaults({**_global_defaults(self.hass), **user_input}),
                self._target_unique_id,
            )
            state = self.hass.states.get(self._target_entity_id)
            return self.async_create_entry(
                title=state.name if state else self._target_entity_id,
                data=data,
            )

        return self.async_show_form(
            step_id="thermostat_options",
            data_schema=_options_schema(_global_defaults(self.hass)),
        )

    def _target_schema(self) -> vol.Schema:
        return vol.Schema(
            {
                vol.Required("target_entity"): selector.EntitySelector(
                    selector.EntitySelectorConfig(domain=CLIMATE_DOMAIN)
                )
            }
        )

    @staticmethod
    def async_get_options_flow(config_entry):
        return HeatingFailureOptionsFlow(config_entry)


class HeatingFailureOptionsFlow(OptionsFlow):
    """Edit an existing plugin entry."""

    def __init__(self, config_entry) -> None:
        self._config_entry = config_entry

    def _current_values(self) -> dict[str, Any]:
        """Return the values the entry currently uses, for prefill and for writes.

        The options form is prefilled with the values the entry actually uses,
        not only with the keys it stores: a dedicated entry is complete, so the
        two are the same, and a legacy partial entry is shown its effective
        values rather than empty fields.
        """
        if is_global_entry(self._config_entry):
            return _global_defaults(self.hass)
        return _defaults(
            resolve_effective(
                self.hass,
                self._config_entry.data.get(CONF_VTHERM_UNIQUE_ID),
            ).values
        )

    async def async_step_init(self, user_input: dict[str, Any] | None = None):
        """Edit the entry, writing every declared key.

        A dedicated entry is complete: a value identical to the global entry is
        stored and used like any other, because the resolution selects a single
        source instead of merging a difference onto it.
        """
        if user_input is not None:
            target = (
                None
                if is_global_entry(self._config_entry)
                else self._config_entry.data.get(CONF_VTHERM_UNIQUE_ID)
            )
            # An omitted key keeps the value the form showed, so the write is
            # always complete and never resets a field to its schema default.
            data = build_entry_data({**self._current_values(), **user_input}, target)
            return self.async_create_entry(title="", data=data)

        return self.async_show_form(
            step_id="init", data_schema=_options_schema(self._current_values())
        )
