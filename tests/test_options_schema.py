"""Tests that the options form reads its bounds from the shared field table."""

from __future__ import annotations

from homeassistant.helpers import selector

from custom_components.vtherm_heating_failure_detection.config_flow import (
    _field_selector,
    _options_schema,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONFIG_FIELDS,
    DEFAULT_CONFIG,
)


def test_options_schema_draws_one_selector_per_field() -> None:
    """The form has one control per shared field, in the table order."""
    schema = _options_schema(DEFAULT_CONFIG)
    assert list(schema.schema) == [field.key for field in CONFIG_FIELDS]


def test_numeric_selectors_carry_the_table_bounds() -> None:
    """A numeric selector shows the bounds, step and unit of the table."""
    for field in CONFIG_FIELDS:
        selector_ = _field_selector(field)
        if not field.numeric:
            continue
        assert isinstance(selector_, selector.NumberSelector)
        config = selector_.config
        assert config["min"] == field.min
        assert config["max"] == field.max
        assert config["step"] == field.step


def test_boolean_and_template_fields_keep_their_selector_kind() -> None:
    """The boolean and template settings keep the controls they always had."""
    by_key = {field.key: field for field in CONFIG_FIELDS}
    assert isinstance(_field_selector(by_key["enabled"]), selector.BooleanSelector)
    assert isinstance(
        _field_selector(by_key["activation_template"]), selector.TemplateSelector
    )


def test_schema_defaults_come_from_the_given_values() -> None:
    """The form pre-fills each control with the value it was given."""
    schema = _options_schema(DEFAULT_CONFIG)
    defaults = {key.default() for key in schema.schema if key.default is not None}
    assert set(DEFAULT_CONFIG.values()) <= {
        value for value in defaults if not callable(value)
    }
