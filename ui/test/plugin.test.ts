/**
 * The contributions, as the dashboard validates and places them.
 *
 * The module is imported for real: its side effect is the registration, which
 * the fake dashboard checks with the same rules as the real one. A misspelled
 * translation key, an identifier that does not start with the plugin's name, or
 * a contribution the engine refuses therefore fails here, before the bundle is
 * published.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeHost, defineHaControlMocks } from "@vtherm/dashboard-sdk/testing";
import type { FakeHost } from "@vtherm/dashboard-sdk/testing";

import { en } from "../src/translations.js";

/** The identifier of the plugin, as Python registers it. */
const PLUGIN_ID = "vtherm_heating_failure_detection";

/** The identifier of a thermostat configuration entry. */
const THERMOSTAT_ID = "entry-1";

/**
 * Register a thermostat that the plugin covers: its device, its climate and the
 * failure sensor that the visibility conditions read.
 */
function registerThermostat(host: FakeHost, covered = true): void {
    const hass = host.hass;
    hass.setDevice({
        id: "device-1",
        identifiers: [["versatile_thermostat", THERMOSTAT_ID]],
        name: "Living room",
    });
    hass.setEntity({
        entity_id: "climate.living_room",
        platform: "versatile_thermostat",
        device_id: "device-1",
        translation_key: "thermostat",
    });
    if (covered) {
        hass.setEntity({
            entity_id: "binary_sensor.living_room_failure",
            platform: PLUGIN_ID,
            device_id: "device-1",
            translation_key: "heating_failure_state",
        });
        hass.setState("binary_sensor.living_room_failure", "off");
    }
    hass.setState("climate.living_room", "heat");
}

let host: FakeHost;

beforeEach(async () => {
    defineHaControlMocks();
    host = createFakeHost({ knownPlugins: [PLUGIN_ID] });
    host.install();
    // A fresh module registry, so the entry point registers into this host
    // rather than into the one of a previous test.
    vi.resetModules();
    await import("../src/main.js");
});

afterEach(() => {
    host.uninstall();
    document.body.replaceChildren();
});

describe("the contributions of the plugin", () => {
    it("declares each of the three expected contributions exactly once", () => {
        expect(host.resolved("thermostat_widget")).toHaveLength(1);
        expect(host.resolved("thermostat_config")).toHaveLength(1);
        expect(host.resolved("general_config")).toHaveLength(1);
        expect(host.issues()).toEqual([]);
    });

    it("declares neither a global widget nor a tab page", () => {
        // The plugin adds no page of its own: its whole surface is one widget
        // and two configuration sections.
        expect(host.resolved("global_widget")).toHaveLength(0);
        expect(host.resolved("tab_page")).toHaveLength(0);
        expect(host.resolved("top_tab")).toHaveLength(0);
    });

    it("titles the two configuration sections with a key the catalog defines", () => {
        for (const hook of ["thermostat_config", "general_config"] as const) {
            for (const entry of host.resolved(hook)) {
                // `resolved` erases the hook-specific type, so the entry is
                // narrowed here: a menu entry carries its title as a key.
                const title = (
                    entry as unknown as { contribution: { title?: string } }
                ).contribution.title;
                expect(title).toBe("contribution.card.title");
                // A title is a key, not a literal: the dashboard shows the raw
                // key when the catalog does not define it.
                expect(Object.keys(en)).toContain(String(title));
            }
        }
    });

    it("gives every contribution an identifier prefixed by the plugin's name", () => {
        for (const hook of [
            "thermostat_widget",
            "thermostat_config",
            "general_config",
        ] as const) {
            for (const entry of host.resolved(hook)) {
                expect(entry.id.startsWith(`${PLUGIN_ID}.`)).toBe(true);
            }
        }
    });

    it("ranges the two configuration sections in the group of the features", () => {
        // The detection can be turned off, so it belongs to the optional
        // features and shares their heading instead of adding one.
        for (const hook of ["thermostat_config", "general_config"] as const) {
            for (const entry of host.resolved(hook)) {
                const group = (
                    entry as unknown as { contribution: { group?: string } }
                ).contribution.group;
                expect(group).toBe("core:features");
            }
        }
    });

    it("draws its own save actions in the two configuration sections", () => {
        const sections = [
            ...host.resolved("thermostat_config"),
            ...host.resolved("general_config"),
        ] as readonly {
            contribution: { readonly save_actions?: "component" | "dashboard" };
        }[];
        expect(sections).toHaveLength(2);
        for (const section of sections) {
            expect(section.contribution.save_actions).toBe("component");
        }
    });

    it("shows the widget and the section only for a covered thermostat", () => {
        registerThermostat(host, true);
        const widgets = host.resolved("thermostat_widget");
        const sections = host.resolved("thermostat_config");

        const context = {
            hass: host.hass,
            thermostatId: THERMOSTAT_ID,
            thermostatType: "over_climate" as const,
            values: {},
            centralValues: {},
        };
        expect(host.visible(widgets, context)).toHaveLength(1);
        expect(host.visible(sections, context)).toHaveLength(1);

        const other = { ...context, thermostatId: "entry-unknown" };
        expect(host.visible(widgets, other)).toHaveLength(0);
        expect(host.visible(sections, other)).toHaveLength(0);
    });

    it("shows nothing for a thermostat whose failure sensor is absent", () => {
        registerThermostat(host, false);
        const context = {
            hass: host.hass,
            thermostatId: THERMOSTAT_ID,
            thermostatType: "over_climate" as const,
            values: {},
            centralValues: {},
        };

        expect(host.visible(host.resolved("thermostat_widget"), context)).toHaveLength(
            0,
        );
        expect(host.visible(host.resolved("thermostat_config"), context)).toHaveLength(
            0,
        );
    });

    it("shows the general section without a thermostat", () => {
        const sections = host.resolved("general_config");

        expect(host.visible(sections, { hass: host.hass, values: {} })).toHaveLength(1);
    });
});
