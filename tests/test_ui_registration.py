"""Serving the bundle and declaring the plugin to the dashboard.

The dashboard is an optional companion: when it is absent, nothing is served and
nothing is declared, and the integration still loads. These tests pin that
behaviour, the versioned URL, and the fact that the static route is registered
once for the whole start-up.
"""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any

import pytest

from custom_components.vtherm_heating_failure_detection import (
    _async_register_ui_plugin,
    _async_unregister_ui_plugin,
    _dashboard_is_loaded,
    _manifest_version,
)
from custom_components.vtherm_heating_failure_detection.const import (
    DASHBOARD_DOMAIN,
    DASHBOARD_VERSION,
    DATA_STATIC_PATH_REGISTERED,
    DATA_UI_PLUGIN_REGISTERED,
    DOMAIN,
    STATIC_URL,
    UI_BUNDLE_NAME,
    WWW_DIR,
)
from helpers import FakeHass

MANIFEST = (
    Path(__file__).resolve().parent.parent
    / "custom_components"
    / "vtherm_heating_failure_detection"
    / "manifest.json"
)


class FakeHttp:
    """The static-path registry of the HTTP component."""

    def __init__(self, *, already_served: bool = False) -> None:
        self.registered: list[tuple[str, str, bool]] = []
        self.already_served = already_served

    async def async_register_static_paths(self, configs: list[Any]) -> None:
        if self.already_served:
            raise RuntimeError("static path already registered")
        for config in configs:
            self.registered.append(
                (config.url_path, config.path, getattr(config, "cache_headers", True))
            )


class FakeApi:
    """The VTherm API surface used by the plugin registration."""

    def __init__(self) -> None:
        self.declared: list[tuple[str, str, str]] = []
        self.withdrawn: list[str] = []

    def register_ui_plugin(
        self, plugin_id: str, js_url: str, dashboard_version: str
    ) -> None:
        self.declared.append((plugin_id, js_url, dashboard_version))

    def unregister_ui_plugin(self, plugin_id: str) -> None:
        self.withdrawn.append(plugin_id)


@pytest.fixture(name="hass")
def hass_fixture(monkeypatch: pytest.MonkeyPatch) -> FakeHass:
    hass = FakeHass()
    hass.http = FakeHttp()
    hass.api = FakeApi()

    monkeypatch.setattr(
        "custom_components.vtherm_heating_failure_detection.VThermAPI.get_vtherm_api",
        staticmethod(lambda _hass: hass.api),
    )
    return hass


def _with_dashboard(hass: FakeHass) -> None:
    hass.config.components = {DASHBOARD_DOMAIN}


# ---------------------------------------------------------------------------
# The manifest carries the served version
# ---------------------------------------------------------------------------


def test_the_version_is_read_from_the_manifest() -> None:
    """The URL is versioned from the manifest, not from a duplicated constant."""
    expected = json.loads(MANIFEST.read_text(encoding="utf-8"))["version"]
    assert _manifest_version() == expected


def test_the_dashboard_dependency_is_declared() -> None:
    """The dashboard must load before this integration tries to register."""
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert "vtherm_dashboard" in manifest["after_dependencies"]
    assert "http" in manifest["after_dependencies"]


# ---------------------------------------------------------------------------
# Absent dashboard
# ---------------------------------------------------------------------------


def test_nothing_is_declared_without_the_dashboard(hass: FakeHass) -> None:
    """A missing dashboard is not an error: nothing is served nor declared."""
    assert _dashboard_is_loaded(hass) is False

    asyncio.run(_async_register_ui_plugin(hass))

    assert hass.http.registered == []
    assert hass.api.declared == []
    assert DATA_UI_PLUGIN_REGISTERED not in hass.data.get(DOMAIN, {})


# ---------------------------------------------------------------------------
# Present dashboard
# ---------------------------------------------------------------------------


def test_the_bundle_is_served_and_declared(hass: FakeHass) -> None:
    """The route is served from www and the URL carries the manifest version."""
    _with_dashboard(hass)

    asyncio.run(_async_register_ui_plugin(hass))

    assert hass.http.registered == [(STATIC_URL, str(WWW_DIR), False)]
    plugin_id, url, version = hass.api.declared[0]
    assert plugin_id == DOMAIN
    assert url == f"{STATIC_URL}/{UI_BUNDLE_NAME}?v={_manifest_version()}"
    assert version == DASHBOARD_VERSION


def test_the_route_is_registered_once_for_the_whole_start_up(
    hass: FakeHass,
) -> None:
    """A second entry loading does not try to serve the route again."""
    _with_dashboard(hass)

    asyncio.run(_async_register_ui_plugin(hass))
    asyncio.run(_async_register_ui_plugin(hass))

    assert len(hass.http.registered) == 1
    assert len(hass.api.declared) == 1
    assert hass.data[DOMAIN][DATA_STATIC_PATH_REGISTERED] is True


def test_an_already_served_route_does_not_fail_the_load(
    hass: FakeHass, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A path served by another module is tolerated, and the declaration goes on."""
    _with_dashboard(hass)
    hass.http.already_served = True

    asyncio.run(_async_register_ui_plugin(hass))

    assert hass.http.registered == []
    assert len(hass.api.declared) == 1


# ---------------------------------------------------------------------------
# Unloading
# ---------------------------------------------------------------------------


def test_the_declaration_is_withdrawn_on_unload(hass: FakeHass) -> None:
    """The last unload removes the declaration, so a reload declares it afresh."""
    _with_dashboard(hass)
    asyncio.run(_async_register_ui_plugin(hass))

    _async_unregister_ui_plugin(hass)

    assert hass.api.withdrawn == [DOMAIN]
    assert DATA_UI_PLUGIN_REGISTERED not in hass.data[DOMAIN]


def test_withdrawing_twice_is_a_no_op(hass: FakeHass) -> None:
    """A second unload does not report a withdrawal that did not happen."""
    _with_dashboard(hass)
    asyncio.run(_async_register_ui_plugin(hass))

    _async_unregister_ui_plugin(hass)
    _async_unregister_ui_plugin(hass)

    assert hass.api.withdrawn == [DOMAIN]
