/**
 * The entry point of the plugin: define the elements, then declare the
 * contributions to the dashboard.
 *
 * Three contributions, none of which replaces or removes a native one:
 *
 * - `thermostat_widget`: the failure state of one thermostat, on its overview,
 *   shown only for a thermostat that the plugin covers;
 * - `thermostat_config`: the settings of one thermostat, with the scope switch,
 *   drawing its own save bar;
 * - `general_config`: the same card for the global entry, without the scope
 *   switch, which has no target there.
 *
 * The dashboard is asked for the components of Home Assistant before the card
 * may draw a selector, so a page opened directly does not show an empty form;
 * the wait is bounded, and the card falls back to its plain elements.
 */

import {
    CORE_MENU_GROUPS,
    ensureHaControls,
    registerUiPlugin,
} from "@vtherm/dashboard-sdk";

import { HeatingFailureConfigCard } from "./config-card.js";
import { isDetectedThermostat } from "./entities.js";
import { translations } from "./translations.js";
import { HeatingFailureWidget } from "./widget.js";

/** The identifier of the plugin, the one registered in Python. */
const PLUGIN_ID = "vtherm_heating_failure_detection";

/** Define an element once: a module can be imported twice, in a reload. */
function define(tag: string, element: CustomElementConstructor): void {
    if (customElements.get(tag) === undefined) {
        customElements.define(tag, element);
    }
}

define("vtherm-heating-failure-widget", HeatingFailureWidget);
define("vtherm-heating-failure-config", HeatingFailureConfigCard);

// The selectors of the configuration card are the components of Home
// Assistant. Waiting for them is bounded by the SDK, and it never rejects: a
// missing component only means the card draws its fallback.
void ensureHaControls();

registerUiPlugin({
    id: PLUGIN_ID,
    translations,
    contributions: {
        thermostat_widget: [
            {
                id: `${PLUGIN_ID}.widget.failure_state`,
                component: "vtherm-heating-failure-widget",
                size: { columns: 1, rows: 2 },
                placement: { last: true },
                // The failure sensor exists only for a covered thermostat, so
                // the condition is exact without reading the configuration.
                visible: ({ hass, thermostatId }) =>
                    isDetectedThermostat(hass, thermostatId),
            },
        ],
        thermostat_config: [
            {
                id: `${PLUGIN_ID}.tab.settings`,
                title: "contribution.card.title",
                icon: "mdi:radiator-off",
                component: "vtherm-heating-failure-config",
                group: CORE_MENU_GROUPS.features,
                placement: { last: true },
                // The card owns its cycle: the dashboard's draft cannot save our
                // fields, so it must draw no save bar of its own.
                save_actions: "component",
                visible: ({ hass, thermostatId }) =>
                    isDetectedThermostat(hass, thermostatId),
            },
        ],
        general_config: [
            {
                id: `${PLUGIN_ID}.tab.global`,
                title: "contribution.card.title",
                icon: "mdi:radiator-off",
                component: "vtherm-heating-failure-config",
                group: CORE_MENU_GROUPS.features,
                placement: { last: true },
                save_actions: "component",
            },
        ],
    },
});
