"""Refusals of the config flow.

The global entry is created by the integration when it is set up, so a user flow
is only ever about personalising one thermostat. Without a global entry there is
nothing to personalise, and the flow must abort rather than create a dedicated
entry that would have no fallback.

The flow is exercised directly: what is under test is the decision it takes, not
Home Assistant's flow manager.
"""

from __future__ import annotations

import asyncio
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.data_entry_flow import FlowResultType

from custom_components.vtherm_heating_failure_detection.config_flow import (
    HeatingFailureConfigFlow,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_DELAY_MINUTES,
    DOMAIN,
)
from helpers import FakeHass


def _flow(hass: FakeHass) -> HeatingFailureConfigFlow:
    flow = HeatingFailureConfigFlow()
    flow.hass = hass  # type: ignore[assignment]
    flow.context = {}
    return flow


def _run(flow: HeatingFailureConfigFlow, **kwargs: Any) -> dict[str, Any]:
    return asyncio.run(flow.async_step_user(**kwargs))


def _global_entry(hass: FakeHass) -> ConfigEntry:
    return hass.config_entries.add_plugin_entry(
        data={CONF_DELAY_MINUTES: 20}, title="Heating failure defaults"
    )


def test_a_dedicated_entry_is_refused_without_a_global_entry() -> None:
    """Without a global entry the flow stops instead of creating a bare entry."""
    hass = FakeHass()
    result = _run(_flow(hass))
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "no_global_entry"
    assert hass.config_entries.entries == []


def test_the_first_step_is_no_longer_the_global_form() -> None:
    """The flow asks which thermostat to personalise, not the global values."""
    hass = FakeHass()
    _global_entry(hass)

    result = _run(_flow(hass))

    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "thermostat"
    assert "target_entity" in result["data_schema"].schema


def test_the_thermostat_options_step_also_refuses_without_a_global_entry() -> None:
    """A flow that reached the options step before the entry vanished stops."""
    hass = FakeHass()
    flow = _flow(hass)
    flow._target_unique_id = "vt-uid-1"  # noqa: SLF001
    result = asyncio.run(flow.async_step_thermostat_options())
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "no_global_entry"


def test_the_created_entry_is_dedicated_and_complete() -> None:
    """A personalised thermostat gets a complete entry carrying its target."""
    hass = FakeHass()
    _global_entry(hass)
    flow = _flow(hass)
    flow._target_unique_id = "vt-uid-1"  # noqa: SLF001
    flow._target_entity_id = "climate.living_room"  # noqa: SLF001

    result = asyncio.run(
        flow.async_step_thermostat_options(
            {
                CONF_DELAY_MINUTES: 15,
            }
        )
    )

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["vtherm_unique_id"] == "vt-uid-1"
    assert result["data"][CONF_DELAY_MINUTES] == 15
    assert result["data"]["vtherm_unique_id"] != DOMAIN
