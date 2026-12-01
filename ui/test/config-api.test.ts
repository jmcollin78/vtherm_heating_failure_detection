/**
 * The call side of the WebSocket contract.
 *
 * The cases below fix the shape of the three messages and the reading of a
 * refusal: the property `code` first, then the nested `data.code` that a Home
 * Assistant error carries when it was raised with a translation key.
 */

import { describe, expect, it } from "vitest";

import { createFakeHass } from "@vtherm/dashboard-sdk/testing";

import {
    WS_GET_CONFIG,
    WS_SAVE_CONFIG,
    WS_SET_SCOPE,
    errorCodeOf,
    readConfig,
    saveConfig,
    setScope,
} from "../src/config-api.js";

/** The identifier of a thermostat configuration entry. */
const THERMOSTAT_ID = "entry-1";

describe("the names of the commands", () => {
    it("are the three the integration registers", () => {
        expect(WS_GET_CONFIG).toBe("vtherm_heating_failure_detection/config/get");
        expect(WS_SAVE_CONFIG).toBe("vtherm_heating_failure_detection/config/save");
        expect(WS_SET_SCOPE).toBe("vtherm_heating_failure_detection/config/scope");
    });
});

describe("the reading of a refusal", () => {
    it("reads the code of the error itself", () => {
        expect(errorCodeOf({ code: "out_of_range" })).toBe("out_of_range");
    });

    it("reads the code nested in the data of the error", () => {
        // A `HomeAssistantError` raised with a translation key carries its code
        // there, which is what the websocket connection sends to the browser.
        expect(errorCodeOf({ message: "refused", data: { code: "no_global_entry" } })).toBe(
            "no_global_entry",
        );
    });

    it("prefers the outer code when both are present", () => {
        expect(
            errorCodeOf({ code: "invalid_type", data: { code: "out_of_range" } }),
        ).toBe("invalid_type");
    });

    it("returns nothing for a value that names no code", () => {
        expect(errorCodeOf(undefined)).toBeUndefined();
        expect(errorCodeOf(null)).toBeUndefined();
        expect(errorCodeOf("boom")).toBeUndefined();
        expect(errorCodeOf({ message: "boom" })).toBeUndefined();
        expect(errorCodeOf({ code: "" })).toBeUndefined();
        expect(errorCodeOf({ data: { code: 3 } })).toBeUndefined();
        expect(errorCodeOf({ data: null })).toBeUndefined();
    });
});

describe("the messages", () => {
    /** A fake `hass` that records the last message the card sent. */
    function recordingHass(): {
        hass: ReturnType<typeof createFakeHass>;
        sent: () => Record<string, unknown> | undefined;
    } {
        const hass = createFakeHass();
        let last: Record<string, unknown> | undefined;
        hass.setWebSocketHandler((message) => {
            last = message;
            return "answer";
        });
        return { hass, sent: () => last };
    }

    it("asks for the global values with no thermostat", async () => {
        const { hass, sent } = recordingHass();

        await expect(readConfig(hass, undefined)).resolves.toBe("answer");
        expect(sent()).toEqual({ type: WS_GET_CONFIG, thermostat: null });
    });

    it("asks for the values of a named thermostat", async () => {
        const { hass, sent } = recordingHass();

        await expect(readConfig(hass, THERMOSTAT_ID)).resolves.toBe("answer");
        expect(sent()).toEqual({
            type: WS_GET_CONFIG,
            thermostat: THERMOSTAT_ID,
        });
    });

    it("writes a batch against the named thermostat", async () => {
        const { hass, sent } = recordingHass();

        await expect(
            saveConfig(hass, THERMOSTAT_ID, { delay_minutes: 20 }),
        ).resolves.toBe("answer");
        expect(sent()).toEqual({
            type: WS_SAVE_CONFIG,
            thermostat: THERMOSTAT_ID,
            values: { delay_minutes: 20 },
        });
    });

    it("switches the scope of the named thermostat", async () => {
        const { hass, sent } = recordingHass();

        await expect(setScope(hass, THERMOSTAT_ID, "dedicated")).resolves.toBe(
            "answer",
        );
        expect(sent()).toEqual({
            type: WS_SET_SCOPE,
            thermostat: THERMOSTAT_ID,
            scope: "dedicated",
        });
    });
});
