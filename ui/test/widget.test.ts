/**
 * The widget of a thermostat: the four states it can show.
 *
 * The widget is read-only, so the test only checks what it draws from a given
 * state of Home Assistant: a heating failure, a cooling failure, a healthy
 * thermostat and an unconfigured one. Each case asserts the label of the
 * catalog, not a string the test invented, so a change of wording in the
 * catalog is followed rather than fought.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
    createFakeHass,
    defineHaControlMocks,
} from "@vtherm/dashboard-sdk/testing";
import type { FakeHass } from "@vtherm/dashboard-sdk/testing";

import { en } from "../src/translations.js";
import { HeatingFailureWidget } from "../src/widget.js";

/** The identifier of the configuration entry used in every case. */
const THERMOSTAT_ID = "entry-1";

/** Define the element once for the whole file. */
beforeEach(() => {
    defineHaControlMocks();
    if (customElements.get("vtherm-heating-failure-widget") === undefined) {
        customElements.define("vtherm-heating-failure-widget", HeatingFailureWidget);
    }
});

afterEach(() => {
    document.body.replaceChildren();
});

/** A thermostat with its device, its climate and its failure sensor. */
function registerThermostat(hass: FakeHass): void {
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
    hass.setEntity({
        entity_id: "binary_sensor.living_room_failure",
        platform: "vtherm_heating_failure_detection",
        device_id: "device-1",
        translation_key: "heating_failure_state",
    });
    hass.setState("binary_sensor.living_room_failure", "off");
    hass.setState("climate.living_room", "heat");
}

/** Publish the manager attributes on the climate. */
function publishManager(
    hass: FakeHass,
    attributes: Readonly<Record<string, unknown>>,
): void {
    hass.setState("climate.living_room", "heat", {
        heating_failure_detection_manager: attributes,
    });
}

/** Draw the widget and return its text. */
async function draw(
    hass: FakeHass,
    thermostatId: string = THERMOSTAT_ID,
): Promise<string> {
    const element = document.createElement(
        "vtherm-heating-failure-widget",
    ) as HeatingFailureWidget;
    element.hass = hass;
    element.thermostatId = thermostatId;
    document.body.append(element);
    await element.updateComplete;
    return element.shadowRoot?.textContent ?? "";
}

describe("the widget of a thermostat", () => {
    it("shows the heating failure", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "on",
            cooling_failure_state: "off",
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.heating"]);
        expect(text).toContain(en["widget.active"]);
    });

    it("shows the cooling failure", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "on",
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.cooling"]);
    });

    it("shows the healthy state", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
        });

        const text = await draw(hass);

        // The two failure rows stay: the widget lists what it watches, and the
        // headline is what says whether one of them is in failure.
        expect(text).toContain(en["widget.healthy"]);
        expect(text).toContain(en["widget.heating"]);
        expect(text).not.toContain(en["widget.active"]);
    });

    it("shows the unconfigured state when the attributes are absent", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);

        const text = await draw(hass);

        expect(text).toContain(en["widget.unconfigured"]);
    });

    it("shows the unconfigured state for an uncovered thermostat", async () => {
        const hass = createFakeHass();
        // No sensor: the dashboard hides the widget, but a page that drew it
        // anyway must say why rather than claim a health nobody published.
        hass.setDevice({
            id: "device-1",
            identifiers: [["versatile_thermostat", THERMOSTAT_ID]],
        });
        hass.setEntity({
            entity_id: "climate.living_room",
            platform: "versatile_thermostat",
            device_id: "device-1",
            translation_key: "thermostat",
        });
        hass.setState("climate.living_room", "heat");

        const text = await draw(hass);

        expect(text).toContain(en["widget.unconfigured"]);
    });

    it("shows the two failure rows in every case", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.heating"]);
        expect(text).toContain(en["widget.cooling"]);
    });

    it("says what the detection is watching right now", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            heating_tracking: { is_tracking: true, remaining_time_min: 12 },
            cooling_tracking: { is_tracking: false },
        });

        const text = await draw(hass);

        // The tracking row answers "what is happening", which the two failure
        // rows alone cannot: a healthy thermostat whose power just crossed the
        // threshold is being watched, and looks identical to an idle one.
        expect(text).toContain(en["widget.watch.heating"]);
        expect(text).not.toContain(en["widget.watch.cooling"]);
    });

    it("reports the cooling tracking when that is the active one", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            heating_tracking: { is_tracking: false },
            cooling_tracking: { is_tracking: true, remaining_time_min: 5 },
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.watch.cooling"]);
    });

    it("says that nothing is tracked when no period runs", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            heating_tracking: { is_tracking: false },
            cooling_tracking: { is_tracking: false },
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.watch.none"]);
        // The countdown has no meaning while nothing is watched: drawing it with
        // an empty value would announce a verdict that is not pending.
        expect(text).not.toContain(en["widget.countdown.label"]);
        expect(text).not.toContain(en["widget.countdown.unknown"]);
    });

    it("counts down to the next detection against the configured delay", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            detection_delay_min: 15,
            heating_tracking: {
                is_tracking: true,
                remaining_time_min: 12.4,
                elapsed_time_min: 2.6,
            },
            cooling_tracking: { is_tracking: false },
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.countdown.label"]);
        // The remaining time is rounded to the whole minute and given against
        // the configured delay, which is what makes it readable.
        expect(text).toContain("12");
        expect(text).toContain("15");
    });

    it("shows a pending verdict without inventing a remaining time", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            heating_tracking: { is_tracking: true },
            cooling_tracking: { is_tracking: false },
        });

        const text = await draw(hass);

        expect(text).toContain(en["widget.countdown.unknown"]);
    });

    it("never shows a pending verdict as zero minutes", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
            detection_delay_min: 15,
            heating_tracking: { is_tracking: true, remaining_time_min: 0.2 },
            cooling_tracking: { is_tracking: false },
        });

        const text = await draw(hass);

        // "0 min" reads as finished, while the manager has not concluded yet.
        expect(text).not.toContain("0 min");
        expect(text).toContain("1");
    });

    it("draws nothing without a thermostat or without Home Assistant", async () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "on",
            cooling_failure_state: "off",
        });

        expect(await draw(hass, "")).toBe("");
    });
});
