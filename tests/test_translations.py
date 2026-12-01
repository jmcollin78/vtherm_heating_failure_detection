"""The translations shipped with the integration.

Two kinds of text live here: the configuration forms Home Assistant renders, and
the refusal codes the dashboard turns into a message. The refusal codes are the
contract between the integration and the frontend, so a code the integration
returns without a translation would reach the user as a raw identifier. The
tests below hold the five catalogs to the same keys and hold the codes to the
constants that produce them.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from custom_components.vtherm_heating_failure_detection.const import (
    ERR_INVALID_TYPE,
    ERR_NO_CONFIG_ENTRY,
    ERR_NO_GLOBAL_ENTRY,
    ERR_OUT_OF_RANGE,
    ERR_UNKNOWN_FIELD,
)

INTEGRATION_DIR = (
    Path(__file__).resolve().parent.parent
    / "custom_components"
    / "vtherm_heating_failure_detection"
)
TRANSLATIONS_DIR = INTEGRATION_DIR / "translations"
#: The English catalog Home Assistant actually serves. It is the reference the
#: other languages are held to: a key checked against a file Home Assistant never
#: reads would prove nothing about what the user sees.
STRINGS_PATH = TRANSLATIONS_DIR / "en.json"

LANGUAGES = ("en", "fr", "de", "cs", "pl")

REFUSAL_CODES = (
    ERR_OUT_OF_RANGE,
    ERR_INVALID_TYPE,
    ERR_UNKNOWN_FIELD,
    ERR_NO_CONFIG_ENTRY,
    ERR_NO_GLOBAL_ENTRY,
)


def _load(path: Path) -> dict[str, Any]:
    """Return the parsed content of a JSON catalog."""
    return json.loads(path.read_text(encoding="utf-8"))


def _paths(data: Any, prefix: str = "") -> set[str]:
    """Return every leaf path of a nested catalog, dictionaries expanded."""
    found: set[str] = set()
    if isinstance(data, dict):
        for key, value in data.items():
            found |= _paths(value, f"{prefix}.{key}" if prefix else str(key))
    else:
        found.add(prefix)
    return found


def test_the_five_languages_are_shipped() -> None:
    """Every advertised language has a file, English included."""
    for language in LANGUAGES:
        assert (TRANSLATIONS_DIR / f"{language}.json").exists(), language


@pytest.mark.parametrize("language", LANGUAGES)
def test_each_language_matches_the_english_catalog(language: str) -> None:
    """No catalog carries a key English does not have, or lacks one it does.

    A key present only in a translation is never read: it is dead text that a
    reader keeps maintaining. A key missing from a translation is spoken in
    another language. Both are caught by comparing the leaf paths.
    """
    reference = _paths(_load(STRINGS_PATH))
    translated = _paths(_load(TRANSLATIONS_DIR / f"{language}.json"))

    assert translated - reference == set(), f"{language} has orphan keys"
    assert reference - translated == set(), f"{language} lacks keys"


@pytest.mark.parametrize("language", LANGUAGES)
def test_each_refusal_code_has_a_text(language: str) -> None:
    """Every code the commands return carries a message in every language."""
    catalog = _load(TRANSLATIONS_DIR / f"{language}.json")
    exceptions = catalog.get("exceptions", {})

    for code in REFUSAL_CODES:
        assert code in exceptions, f"{language} lacks {code}"
        assert exceptions[code]["message"].strip(), f"{language}: {code} is empty"


def test_the_english_catalog_declares_the_refusal_codes() -> None:
    """The English catalog is the source the translations are checked against."""
    exceptions = _load(STRINGS_PATH).get("exceptions", {})

    assert set(exceptions) == set(REFUSAL_CODES)
