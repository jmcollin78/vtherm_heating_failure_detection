"""The config flow: creating the global entry, then personalising.

Home Assistant only calls ``async_setup_entry`` once an entry exists, so the
integration cannot create the global entry by itself before the first
installation: the first flow is what creates it. A flow started while a global
entry exists only personalises one thermostat.

The flow is exercised directly: what is under test is the decision it takes, not
Home Assistant's flow manager.
"""

from __future__ import annotations

import asyncio
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.data_entry_flow import FlowResultType

from custom_components.vtherm_heating_failure_detection import config_store
from custom_components.vtherm_heating_failure_detection.config_flow import (
    HeatingFailureConfigFlow,
)
from custom_components.vtherm_heating_failure_detection.const import (
    CONF_DELAY_MINUTES,
    CONF_VTHERM_UNIQUE_ID,
    CONFIG_KEYS,
    DOMAIN,
)
from helpers import FakeHass


def _flow(hass: FakeHass) -> HeatingFailureConfigFlow:
    flow = HeatingFailureConfigFlow()
    flow.hass = hass  # type: ignore[assignment]
    flow.context = {}
    return flow


def _run(flow: HeatingFailureConfigFlow, user_input: dict[str, Any] | None = None):
    """Run the first step the way Home Assistant does, with one user input."""
    return asyncio.run(flow.async_step_user(user_input))


def _global_entry(hass: FakeHass) -> ConfigEntry:
    return hass.config_entries.add_plugin_entry(
        data={CONF_DELAY_MINUTES: 20}, title="Heating failure defaults"
    )


def test_a_fresh_install_asks_for_the_global_defaults() -> None:
    """Without any entry the first form is the global defaults, not a thermostat.

    This is the only way the global entry can be created: no entry means no
    ``async_setup_entry``, so the integration itself never runs before it.
    """
    hass = FakeHass()

    result = _run(_flow(hass))

    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "global"
    assert CONF_DELAY_MINUTES in result["data_schema"].schema


def test_accepting_the_global_form_creates_the_global_entry() -> None:
    """The form creates the same entry ``ensure_global_entry`` would create."""
    hass = FakeHass()

    result = _run(_flow(hass), {CONF_DELAY_MINUTES: 20})

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Heating failure defaults"
    assert CONF_VTHERM_UNIQUE_ID not in result["data"]
    assert set(result["data"]) == set(CONFIG_KEYS)


def test_the_first_step_is_no_longer_the_global_form_once_installed() -> None:
    """The flow asks which thermostat to personalise, not the global values."""
    hass = FakeHass()
    _global_entry(hass)

    result = _run(_flow(hass))

    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "thermostat"
    assert "target_entity" in result["data_schema"].schema


def test_the_entry_created_by_the_flow_is_recognised_as_the_global_one() -> None:
    """Setup must not create a second global entry after the first install.

    The flow creates the entry that unlocks ``async_setup_entry``. That setup
    then calls ``ensure_global_entry``, which has to recognise the entry rather
    than add a duplicate: two global entries would make the resolution pick one
    at random and the options form edit the other.
    """
    hass = FakeHass()
    result = _run(_flow(hass), {CONF_DELAY_MINUTES: 20})

    assert result["type"] is FlowResultType.CREATE_ENTRY
    entry = hass.config_entries.add_plugin_entry(
        data=dict(result["data"]), unique_id=DOMAIN, title=result["title"]
    )

    ensured = asyncio.run(config_store.ensure_global_entry(hass))

    assert ensured is entry
    assert len(hass.config_entries.entries) == 1
    assert config_store.resolve_effective(hass, "vt-uid-1").entry_id == entry.entry_id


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
