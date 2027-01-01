# `vtherm_heating_failure_detection` — VTherm Dashboard plugin

This package contains the JavaScript module that the integration registers with
the [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard).
It provides three contributions: a widget for each thermostat, a per-thermostat
configuration page, and a general configuration page.

The plugin declares `DASHBOARD_VERSION = ">=0.5.2-0,<0.6.0"` in
`custom_components/vtherm_heating_failure_detection/const.py`, aligned with the
SDK version range. The dashboard plugin UI requires dashboard 0.5.2 or later;
the dashboard 0.5.x line supports Versatile Thermostat 13 and later. Dashboard
0.4.x is required to keep editing configurations for VTherm 10.x–12.x, but this
plugin's dashboard UI is not loaded there. Failure detection itself does not
require the dashboard. A dashboard SDK update must be accompanied by a contract
check and a bundle rebuild.

The published artifact,
`custom_components/vtherm_heating_failure_detection/www/vtherm-heating-failure-detection.js`,
is committed. The repository has no CI job that installs Node: HACS installs the
component as-is, and the release archives the whole directory. A missing or
stale bundle would therefore go unnoticed in a release.

## Build

Node 22.12+, 24.x, or 26+ is required by the frontend development toolchain.

```bash
npm install
npm run typecheck    # tsc --noEmit
npm run test         # vitest run, happy-dom, test/**/*.test.ts
npm run build        # writes ../custom_components/vtherm_heating_failure_detection/www/
```

`npm run build` empties `www/` (`emptyOutDir: true`) and writes a single ES
module, `vtherm-heating-failure-detection.js`. **Commit the generated file after
every build** together with the sources that produced it. A bundle without its
source, or source without its bundle, makes the released code differ from the
reviewed code.

After an install or update, force a browser refresh (`Ctrl+Shift+R`): the
dashboard imports the module from a versioned URL
(`?v=<manifest version>`).

## Bundled SDK

The dashboard page has no import map. A bare `@vtherm/dashboard-sdk` specifier
cannot be resolved by the browser, so the module would fail to import. The SDK
is bundled and must not be externalized.

The SDK is stateless in the page: when registering, it reads the registry that
the dashboard places on `globalThis.VThermUiPluginRegistry`. Bundles that each
contain a copy of the SDK remain compatible.

Therefore, every SDK version update requires a bundle rebuild.

## Verify the committed bundle

No CI job in this repository compiles the frontend. The committed bundle must
be checked manually before each release by comparing it with a local build:

```bash
npm run build
git diff --exit-code ../custom_components/vtherm_heating_failure_detection/www
```

An empty diff proves that the released bundle matches the sources; a non-empty
diff means the bundle needs to be rebuilt and committed.

The bundle must contain **no unresolved bare imports**. After building:

```bash
grep -nE '^import .* from "[^./]' \
  ../custom_components/vtherm_heating_failure_detection/www/vtherm-heating-failure-detection.js
```

The command should print nothing. Any remaining import refers to a dependency
that was externalized by mistake; the dashboard page has no import map to
resolve it.

## npm registry

The npm registry configured on some development machines may be a company
mirror that does not publish `@vtherm/dashboard-sdk`. In that case, use:

```bash
npm install --registry=https://registry.npmjs.org/
```

## Source layout

| File | Purpose |
| --- | --- |
| `src/main.ts` | Plugin declaration, duplicate-definition guard, `ensureHaControls()`, and contributions. |
| `src/entities.ts` | Widget visibility and reading failure states from the thermostat climate entity. |
| `src/config-api.ts` | The three WebSocket commands and extraction of refusal codes. |
| `src/keys.ts` | Field groups, labels, and field inactivity criteria. |
| `src/fields.ts` | Conversion of integration field types into SDK selectors. |
| `src/config-card.ts` | Configuration card shared by both entry points. |
| `src/widget.ts` | Thermostat widget. |
| `src/base.ts` | Base element class: `hass`, language, and rendering. |
| `src/translations.ts` | Five catalogs and fallback to English. |

## Tests

Tests use the doubles provided by `@vtherm/dashboard-sdk/testing`:
`createFakeHass`, `createFakeHost`, and `defineHaControlMocks`. No real browser
is launched; `happy-dom` is sufficient for Lit elements.

`test/translations.test.ts` also reads
`../custom_components/vtherm_heating_failure_detection/translations/en.json`
and compares the refusal codes declared by the integration with those the
frontend knows how to translate. A code added in Python without corresponding
TypeScript text causes this test to fail.
