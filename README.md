# VTherm Heating Failure Detection

[Lire cette documentation en français](README-fr.md)

Home Assistant plugin for heating and cooling failure detection with [Versatile Thermostat](https://github.com/jmcollin78/versatile_thermostat).

It monitors how temperature responds to commands from the thermostat's proportional algorithm. When an abnormal condition persists, it publishes a Versatile Thermostat-compatible event and exposes a binary sensor for automations.

## How It Works

The plugin creates a `heating_failure_detection` manager for every VTherm with an effective configuration.

- A **heating failure** is detected when requested power is at or above the heating threshold for the configured delay, without sufficient temperature increase.
- A **cooling failure** is detected when requested power is at or below the cooling threshold for the configured delay while the temperature continues to rise.
- Detection is inactive when the VTherm is off, has no proportional algorithm, or when the activation template evaluates to false.
- Both heating and cooling failures are evaluated in the `heat` and `cool` HVAC modes. In `heat` mode, a cooling failure catches a parasitic heat gain while the thermostat asks for heat; in `cool` mode, the same logic detects a cooling system that fails to lower the temperature.
- When Versatile Thermostat provides valve diagnostics, the event also reports a valve that may be stuck open or closed.

Power thresholds are fractions between `0` and `1`: `0.80` means `80%` and `1.0` means `100%`.

## Prerequisites

- Home Assistant with [Versatile Thermostat](https://github.com/jmcollin78/versatile_thermostat) installed and configured.
- A VTherm using a proportional algorithm.
- `vtherm_api` version `0.13.1` or later.
- Optional: [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard) to get the card in the dashboard. Detection works without it.

The plugin depends on the `versatile_thermostat` integration and does not control equipment. It observes VTherm state and reports anomalies.

## Installation

### HACS

[![Open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jmcollin&repository=vtherm_heating_failure_detection&category=Integration)

1. In HACS, add this repository as a custom integration.
2. Install `VTherm Heating Failure Detection`.
3. Restart Home Assistant.
4. Go to **Settings > Devices & services > Add integration** and add `VTherm Heating Failure Detection`.

### Manual Installation

1. Copy [custom_components/vtherm_heating_failure_detection](custom_components/vtherm_heating_failure_detection) to your Home Assistant `custom_components` directory.
2. Restart Home Assistant.
3. Add `VTherm Heating Failure Detection` from **Settings > Devices & services**.

## Configuration

The plugin has two kinds of entries, and value resolution is an **exclusive selection**, never a merge.

### The global entry, created automatically

On its first start, the plugin creates a **global** entry titled `Heating failure defaults`, filled with the default values. It is the shared baseline: every VTherm without a dedicated entry reads those values, and it is also what makes coverage possible. It is never created twice, and an installation that already has one keeps it untouched.

You no longer have to fill in a form to get started: detection is operational as soon as the plugin is installed.

### The dedicated entry, to personalise one thermostat

To give a VTherm its own settings, add an integration entry and select the thermostat. The form opens pre-filled with the current effective values, and the created entry **entirely replaces** the global entry for that thermostat.

Two consequences to keep in mind:

- a dedicated entry is **complete**: it holds every key. A value identical to the global one is really written, and it is the one applied;
- there is **no partial inheritance**. Changing the global entry no longer affects a personalised thermostat, even if it shares some values with it. To be influenced by the global values again, the dedicated entry must be removed from the dashboard.

A dedicated entry is refused when no global entry exists: there would be nothing to personalise. A second dedicated entry for the same thermostat is refused too.

### The settings

| Option                              | Description                                                                               | Default                  |
| ----------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------ |
| Enable detection                    | Enables or disables the detection manager.                                                | Enabled                  |
| Heating threshold                   | Minimum requested power at which insufficient temperature rise is considered.             | `0.9`                    |
| Cooling threshold                   | Maximum requested power below which temperature rise may indicate an anomaly.             | `0.0`                    |
| Minimum expected temperature change | Minimum temperature increase expected during the detection delay.                         | `0.5`                    |
| Detection delay                     | Duration in minutes for which the condition must persist.                                 | `15`                     |
| Activation template                 | Home Assistant template that must return `true`, `1`, `yes`, or `on` to enable detection. | Empty, therefore enabled |

Example template to monitor only while someone is home:

```jinja
{{ is_state('person.alice', 'home') }}
```

If template evaluation fails, detection deliberately remains enabled so a failure is not hidden.

### Thermostat coverage

A VTherm is watched only when it has an **effective configuration**, that is when it is covered by a dedicated entry or by the global entry. The plugin creates no manager for a thermostat covered by neither.

After an entry is created, changed, or removed, only the affected VTherms are reloaded: the one targeted thermostat for a dedicated entry, every non-personalised thermostat for the global entry.

### Coverage break for historical thermostats

**Read this before updating an existing installation.**

Earlier versions read the legacy thresholds published by the Versatile Thermostat core. A VTherm that only had those legacy settings, with no entry of this plugin, was therefore watched anyway. **This is no longer the case.** Legacy settings are no longer a source of coverage: a thermostat that only had them stops being detected after the update.

Concretely:

- a thermostat that already had a dedicated entry stays covered, and its effective values are reconstructed identically at startup (see below);
- a thermostat that already had the global entry stays covered by it;
- a thermostat with **no** entry of this plugin, relying only on the core settings, **loses its coverage**, silently, because the plugin never had an entry in its name.

To bring it back under watch, two options: let it read the global entry created automatically by the update, or create a dedicated entry for it. After the update, check the list of `binary_sensor.*_heating_failure_state` sensors: a sensor that disappeared marks a thermostat that was only covered by the legacy settings.

### Migrating partial dedicated entries

The old model merged by increasing priority: defaults, then the legacy core settings, then the global entry, then what the dedicated entry declared explicitly. A dedicated entry could therefore define a single key and inherit the rest.

On the first start of this version, every incomplete dedicated entry is completed in a single write, following that same priority. The thermostat therefore keeps running with **exactly** the values it applied before the update; only the way they are stored changes. The operation runs once: a complete entry is never rewritten.

If the legacy settings of a thermostat are no longer readable at migration time, the entry is completed from the global entry and the defaults, and a warning is written to the log. Compare the values shown by the card with the ones you expected.

## Dashboard card

The plugin is compatible with [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard). When that dashboard is installed, the plugin declares three contributions there: a per-thermostat widget, a per-thermostat configuration page, and a general configuration page.

Compatibility with the dashboard is declared as `DASHBOARD_VERSION` in `const.py`: versions `>=0.2.0-0,<1.0`. The plugin checks that the `vtherm_dashboard` domain is loaded before declaring anything, and its manifest lists `vtherm_dashboard` in `after_dependencies`, so a dashboard installed later is picked up at the next reload rather than requiring a reinstall.

The widget shows the detection state for a thermostat — active heating failure, active cooling failure, no failure, or detection not configured — followed by what the detection is watching right now (heating, cooling, or nothing) and, when a tracking period is running, the time remaining before the next detection against the configured delay. It is only offered for thermostats that have the plugin's failure sensor.

The configuration page reads and writes the values without going through the options forms. It shows where the displayed values come from, offers to personalise the thermostat (in global scope) or to return to the global values (in dedicated scope), and switches immediately, without waiting for a save. Below the fields it draws the detection window — the delay along the time axis, the expected change along the temperature axis, and two schematic curves, one where heating works and one where it fails — so that the two settings can be read together. A save is atomic: if a single value is refused, none is written, and the refusal is reported at the faulty field. The dashboard commands are restricted to administrators.

The dashboard is optional. Without it, detection works unchanged: the plugin relies on the options forms and the sensors alone. Its contributions are also absent from the dashboard when the dashboard is not installed, without any error in the log.

## Entities, Attributes, and Events

For every per-thermostat configuration, the plugin creates a binary sensor whose unique ID preserves the historical VTherm identifier:

```text
<vtherm_unique_id>_heating_failure_state
```

The sensor is on when either a heating or cooling failure is detected. The VTherm climate entity keeps tracking attributes under `heating_failure_detection_manager`, including individual states, thresholds, delay, and template status.

At every failure start or end, the plugin emits this event:

```text
versatile_thermostat_heating_failure_event
```

Its payload includes `type`, `failure_type`, `on_percent`, `temperature_difference`, `current_temp`, `target_temp`, `threshold`, `detection_delay_min`, `is_enabled_by_template`, and the `root_cause` diagnostic fields.

Example automation that notifies only when a heating failure starts:

```yaml
alias: VTherm heating failure alert
triggers:
  - trigger: event
    event_type: versatile_thermostat_heating_failure_event
    event_data:
      type: heating_failure_start
      failure_type: heating
actions:
  - action: notify.mobile_app_my_phone
    data:
      message: >-
        Heating is not producing the expected temperature increase.
mode: single
```

## Limitations

Detection reports an abnormal thermal response; it cannot by itself confirm the cause of a failure. Check equipment, temperature sensors, target temperature, and heating delay before taking action.

## Languages

The configuration forms, the binary sensor name and the dashboard card texts are translated into English (`en`), French (`fr`), German (`de`), Czech (`cs`) and Polish (`pl`). A key missing from a language is displayed in English.

## Development

The Python tests cover value resolution, validation, the dashboard commands, the migration and the translations:

```bash
pytest -q
```

The frontend lives in [ui/](ui/): Vite, TypeScript, Lit and Vitest. The produced bundle feeds `custom_components/vtherm_heating_failure_detection/www/` and is **committed** with its sources, since this repository has no Node CI. See [ui/README.md](ui/README.md).

```bash
cd ui
npm install
npm test
npm run build   # then commit the produced bundle with its sources
```
