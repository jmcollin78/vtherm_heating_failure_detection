"""Unit tests for the shared field table and the constants it relies on."""

from __future__ import annotations

from custom_components.vtherm_heating_failure_detection.const import (
    CONFIG_FIELD_BY_KEY,
    CONFIG_FIELDS,
    CONFIG_KEYS,
    DASHBOARD_DOMAIN,
    DASHBOARD_VERSION,
    ERR_INVALID_TYPE,
    ERR_NO_CONFIG_ENTRY,
    ERR_NO_GLOBAL_ENTRY,
    ERR_OUT_OF_RANGE,
    ERR_UNKNOWN_FIELD,
    SCOPE_DEDICATED,
    SCOPE_GLOBAL,
    STATIC_URL,
    UI_BUNDLE_NAME,
    WWW_DIR,
)


def test_field_table_covers_every_config_key() -> None:
    """The table describes exactly the settings the plugin stores."""
    assert set(CONFIG_FIELD_BY_KEY) == set(CONFIG_KEYS)


def test_field_table_order_matches_display_order() -> None:
    """The table keeps the six settings in the order the cards draw them."""
    assert [field.key for field in CONFIG_FIELDS] == list(CONFIG_KEYS)


def test_numeric_fields_describe_their_bounds() -> None:
    """Every numeric field carries inclusive bounds and a step."""
    for field in CONFIG_FIELDS:
        if not field.numeric:
            continue
        assert field.min is not None
        assert field.max is not None
        assert field.step is not None
        assert field.min < field.max


def test_bounds_match_the_documented_values() -> None:
    """The bounds of the six settings are the ones the specs publish."""
    assert (
        CONFIG_FIELD_BY_KEY["heating_percent_threshold"].min,
        CONFIG_FIELD_BY_KEY["heating_percent_threshold"].max,
        CONFIG_FIELD_BY_KEY["heating_percent_threshold"].step,
    ) == (0.0, 1.0, 0.01)
    assert (
        CONFIG_FIELD_BY_KEY["cooling_percent_threshold"].min,
        CONFIG_FIELD_BY_KEY["cooling_percent_threshold"].max,
        CONFIG_FIELD_BY_KEY["cooling_percent_threshold"].step,
    ) == (0.0, 1.0, 0.01)
    assert (
        CONFIG_FIELD_BY_KEY["temperature_delta"].min,
        CONFIG_FIELD_BY_KEY["temperature_delta"].max,
        CONFIG_FIELD_BY_KEY["temperature_delta"].step,
    ) == (0.0, 5.0, 0.01)
    assert (
        CONFIG_FIELD_BY_KEY["delay_minutes"].min,
        CONFIG_FIELD_BY_KEY["delay_minutes"].max,
        CONFIG_FIELD_BY_KEY["delay_minutes"].step,
    ) == (1.0, 1440.0, 1.0)


def test_text_and_boolean_fields_have_no_numeric_bounds() -> None:
    """A non-numeric field is not bounded, so a card draws no number input."""
    assert not CONFIG_FIELD_BY_KEY["enabled"].numeric
    assert not CONFIG_FIELD_BY_KEY["activation_template"].numeric


def test_the_activation_template_is_a_template_field_with_an_example() -> None:
    """The template setting is drawn as a template, with an example in the box.

    A plain text box would hide that the value is a Jinja expression, and an
    empty box would leave the user guessing what one looks like.
    """
    field = CONFIG_FIELD_BY_KEY["activation_template"]

    assert field.kind == "template"
    assert field.placeholder == "{{ True }}"


def test_only_the_template_field_carries_a_placeholder() -> None:
    """A hint is given where an example is worth more than a sentence."""
    with_placeholder = [
        field.key for field in CONFIG_FIELDS if field.placeholder is not None
    ]

    assert with_placeholder == ["activation_template"]


def test_scope_and_error_codes_are_stable_strings() -> None:
    """The codes crossing the WebSocket boundary are the documented ones."""
    assert SCOPE_GLOBAL == "global"
    assert SCOPE_DEDICATED == "dedicated"
    assert ERR_OUT_OF_RANGE == "out_of_range"
    assert ERR_INVALID_TYPE == "invalid_type"
    assert ERR_UNKNOWN_FIELD == "unknown_field"
    assert ERR_NO_CONFIG_ENTRY == "no_config_entry"
    assert ERR_NO_GLOBAL_ENTRY == "no_global_entry"


def test_bundle_distribution_constants_are_declared() -> None:
    """The static route, the bundle folder and the dashboard contract exist."""
    assert STATIC_URL.startswith("/")
    assert WWW_DIR.name == "www"
    assert UI_BUNDLE_NAME.endswith(".js")
    assert DASHBOARD_DOMAIN == "vtherm_dashboard"
    assert DASHBOARD_VERSION
