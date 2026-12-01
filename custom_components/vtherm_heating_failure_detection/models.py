"""Published shape of the resolved configuration.

The resolved values themselves live in :mod:`config_store`, which is the single
place that knows how a thermostat selects its source. This module keeps only
what the detection publishes about them, so the attribute shape is written once
and asserted by a test.
"""

from __future__ import annotations

from typing import Any

from .const import CONF_ACTIVATION_TEMPLATE, CONFIG_KEYS


def public_config(config: dict[str, Any]) -> dict[str, Any]:
    """Return config suitable for state attributes without the template object.

    The activation template is withheld on purpose: it is a Jinja string a card
    cannot render, and it has always been omitted from the published attributes.
    """
    return {
        key: value for key, value in config.items() if key != CONF_ACTIVATION_TEMPLATE
    }


__all__ = ["CONFIG_KEYS", "public_config"]
