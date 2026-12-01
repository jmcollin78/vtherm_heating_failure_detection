/**
 * Reading the failure state off the states Home Assistant publishes.
 *
 * The cases below are the ones the widget and the two visibility conditions rely
 * on: a covered thermostat, an uncovered one, a thermostat in heating failure, a
 * thermostat in cooling failure, a healthy one and one whose attributes are
 * missing.
 */

import { describe, expect, it } from "vitest";

import { createFakeHass } from "@vtherm/dashboard-sdk/testing";
import type { FakeHass } from "@vtherm/dashboard-sdk/testing";

import {
    KEY_FAILURE_SENSOR,
    MANAGER_ATTRIBUTES_KEY,
    climateOf,
    failureSensorOf,
    failureStateOf,
    isDetectedThermostat,
    thermostatName,
} from "../src/entities.js";

/** The identifier of the configuration entry used in every case. */
const THERMOSTAT_ID = "entry-1";

/** The device and the climate of a thermostat, with or without its sensor. */
function registerThermostat(
    hass: FakeHass,
    options: { sensor?: boolean; name?: string } = {},
): void {
    hass.setDevice({
        id: "device-1",
        identifiers: [["versatile_thermostat", THERMOSTAT_ID]],
        ...(options.name === undefined ? {} : { name: options.name }),
    });
    hass.setEntity({
        entity_id: "climate.living_room",
        platform: "versatile_thermostat",
        device_id: "device-1",
        translation_key: "thermostat",
    });
    // The sensor is what makes the thermostat visible to the plugin, so it is
    // registered unless a test explicitly wants a thermostat without it.
    if (options.sensor !== false) {
        hass.setEntity({
            entity_id: "binary_sensor.living_room_failure",
            platform: "vtherm_heating_failure_detection",
            device_id: "device-1",
            translation_key: KEY_FAILURE_SENSOR,
        });
        hass.setState("binary_sensor.living_room_failure", "off");
    }
    hass.setState("climate.living_room", "heat");
}

/** Publish the manager attributes on the climate of the thermostat. */
function publishManager(
    hass: FakeHass,
    attributes: Readonly<Record<string, unknown>>,
): void {
    hass.setState("climate.living_room", "heat", {
        [MANAGER_ATTRIBUTES_KEY]: attributes,
    });
}

describe("the visibility predicate", () => {
    it("covers a thermostat whose failure sensor exists", () => {
        const hass = createFakeHass();
        registerThermostat(hass);

        expect(isDetectedThermostat(hass, THERMOSTAT_ID)).toBe(true);
    });

    it("covers no thermostat whose failure sensor is absent", () => {
        const hass = createFakeHass();
        registerThermostat(hass, { sensor: false });

        expect(isDetectedThermostat(hass, THERMOSTAT_ID)).toBe(false);
    });

    it("covers nothing without an identifier", () => {
        const hass = createFakeHass();
        registerThermostat(hass);

        expect(isDetectedThermostat(hass, "")).toBe(false);
        expect(isDetectedThermostat(hass, "entry-unknown")).toBe(false);
    });

    it("covers nothing when the registries are missing", () => {
        const hass = createFakeHass();

        expect(isDetectedThermostat(hass, THERMOSTAT_ID)).toBe(false);
        expect(failureSensorOf(hass, THERMOSTAT_ID)).toBeUndefined();
        expect(climateOf(hass, THERMOSTAT_ID)).toBeUndefined();
    });
});

describe("the failure state", () => {
    it("reports a heating failure from its attribute", () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "on",
            cooling_failure_state: "off",
        });

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("heating");
    });

    it("reports a cooling failure from its attribute", () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "on",
        });

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("cooling");
    });

    it("reports a healthy thermostat with the two states off", () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "off",
            cooling_failure_state: "off",
        });

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("healthy");
    });

    it("prefers the heating failure when the two are on", () => {
        // The two cannot be active at once, the manager stopping one before it
        // watches the other; if a stale state says otherwise, the heating case
        // is the one the plugin exists for.
        const hass = createFakeHass();
        registerThermostat(hass);
        publishManager(hass, {
            heating_failure_state: "on",
            cooling_failure_state: "on",
        });

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("heating");
    });

    it("reports an unconfigured thermostat when the attributes are absent", () => {
        const hass = createFakeHass();
        registerThermostat(hass);

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("unconfigured");
    });

    it("claims no health without a reading", () => {
        // A thermostat whose climate is not in the states must not be shown as
        // healthy: the widget would assert a fact nobody published.
        const hass = createFakeHass();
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

        expect(failureStateOf(hass, THERMOSTAT_ID)).toBe("unconfigured");
    });
});

describe("the displayed name", () => {
    it("uses the name of the device first", () => {
        const hass = createFakeHass();
        registerThermostat(hass, { name: "Living room" });

        expect(thermostatName(hass, THERMOSTAT_ID)).toBe("Living room");
    });

    it("falls back to the friendly name of the climate", () => {
        const hass = createFakeHass();
        registerThermostat(hass);
        hass.setState("climate.living_room", "heat", {
            friendly_name: "Séjour",
        });

        expect(thermostatName(hass, THERMOSTAT_ID)).toBe("Séjour");
    });

    it("falls back to the identifier rather than a blank title", () => {
        const hass = createFakeHass();

        expect(thermostatName(hass, THERMOSTAT_ID)).toBe(THERMOSTAT_ID);
    });
});
