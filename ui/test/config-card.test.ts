/**
 * The configuration card: the read, the draft, the save and the refusals.
 *
 * The card is drawn on a fake `hass` that answers the three commands the way the
 * integration does. The test acts as the user: it changes a selector, then
 * presses a button, and reads the state the card shows afterwards.
 *
 * The server side is simulated, not mocked field by field: the handler applies
 * the integration's rule — an out-of-range value is refused with the code
 * `out_of_range`, and no value is written — so a card that wrote anyway would
 * fail here.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
    createFakeHass,
    defineHaControlMocks,
} from "@vtherm/dashboard-sdk/testing";
import type { FakeHass } from "@vtherm/dashboard-sdk/testing";

import type { ConfigPayload, FieldPayload, Scope } from "../src/config-api.js";
import { HeatingFailureConfigCard } from "../src/config-card.js";
import { en } from "../src/translations.js";

/** The identifier of the thermostat entry used in every case. */
const THERMOSTAT_ID = "entry-1";

/** The two fields used in most cases: one bounded number, one boolean. */
const FIELDS: readonly FieldPayload[] = [
    {
        key: "heating_percent_threshold",
        kind: "number",
        min: 0,
        max: 1,
        step: 0.01,
        unit: "",
    },
    { key: "enabled", kind: "boolean" },
];

/** The values of the global entry, as the integration answers them. */
const GLOBAL_VALUES = { heating_percent_threshold: 0.5, enabled: true };

/** What the fake server holds, and how it answers. */
interface Server {
    /** The values of the dedicated entry, or `undefined` when the thermostat is global. */
    dedicated: Record<string, unknown> | undefined;
    /** The number of writes the server accepted. */
    writes: number;
}

/** A payload of a given scope. */
function payloadOf(
    scope: Scope,
    values: Readonly<Record<string, unknown>>,
): ConfigPayload {
    return {
        thermostat: scope === "dedicated" ? THERMOSTAT_ID : null,
        scope,
        entry_id: scope === "dedicated" ? "dedicated-entry" : "global-entry",
        values,
        fields: FIELDS,
    };
}

/** Install the fake server on a fake `hass`. */
function serve(hass: FakeHass, server: Server): void {
    hass.setWebSocketHandler((message) => {
        const type = message["type"];
        if (type === "vtherm_heating_failure_detection/config/get") {
            return server.dedicated === undefined
                ? payloadOf("global", GLOBAL_VALUES)
                : payloadOf("dedicated", server.dedicated);
        }
        if (type === "vtherm_heating_failure_detection/config/scope") {
            server.dedicated =
                message["scope"] === "dedicated"
                    ? { ...GLOBAL_VALUES }
                    : undefined;
            return server.dedicated === undefined
                ? payloadOf("global", GLOBAL_VALUES)
                : payloadOf("dedicated", server.dedicated);
        }
        // A save: the integration validates the whole batch and writes nothing
        // when one value is refused.
        const values = message["values"] as Record<string, unknown>;
        const errors: Record<string, string> = {};
        for (const [key, value] of Object.entries(values)) {
            if (
                key === "heating_percent_threshold" &&
                (typeof value !== "number" || value < 0 || value > 1)
            ) {
                errors[key] = "out_of_range";
            }
        }
        if (Object.keys(errors).length > 0) {
            const current =
                server.dedicated === undefined
                    ? payloadOf("global", GLOBAL_VALUES)
                    : payloadOf("dedicated", server.dedicated);
            return { ...current, errors, saved: false };
        }
        server.writes += 1;
        if (server.dedicated === undefined) {
            return {
                ...payloadOf("global", { ...GLOBAL_VALUES, ...values }),
                errors: {},
                saved: true,
            };
        }
        server.dedicated = { ...server.dedicated, ...values };
        return {
            ...payloadOf("dedicated", server.dedicated),
            errors: {},
            saved: true,
        };
    });
}

/** Draw the card and wait for its first read. */
async function drawCard(
    hass: FakeHass,
    thermostatId: string,
): Promise<HeatingFailureConfigCard> {
    const card = document.createElement(
        "vtherm-heating-failure-config",
    ) as HeatingFailureConfigCard;
    card.hass = hass;
    card.thermostatId = thermostatId;
    document.body.append(card);
    await settle(card);
    return card;
}

/** Wait for the card to finish whatever it started, then render. */
async function settle(card: HeatingFailureConfigCard): Promise<void> {
    for (let turn = 0; turn < 8; turn += 1) {
        await Promise.resolve();
        await card.updateComplete;
    }
}

/** The text the card shows. */
function textOf(card: HeatingFailureConfigCard): string {
    return card.shadowRoot?.textContent ?? "";
}

/** The button whose label contains the given text. */
function buttonOf(
    card: HeatingFailureConfigCard,
    label: string,
): HTMLButtonElement | undefined {
    return [...(card.shadowRoot?.querySelectorAll("button") ?? [])].find((button) =>
        (button.textContent ?? "").includes(label),
    );
}

/** The selector of a field, by its label. */
function selectorOf(
    card: HeatingFailureConfigCard,
    label: string,
): HTMLElement | undefined {
    return [...(card.shadowRoot?.querySelectorAll("ha-selector") ?? [])].find(
        (element) => (element as { label?: string }).label === label,
    ) as HTMLElement | undefined;
}

/** Act as the user changing a selector. */
async function change(
    card: HeatingFailureConfigCard,
    label: string,
    value: unknown,
): Promise<void> {
    const selector = selectorOf(card, label) as
        | (HTMLElement & { change(value: unknown): void })
        | undefined;
    if (selector === undefined) {
        throw new Error(`no selector labelled ${label}`);
    }
    selector.change(value);
    await settle(card);
}

/** Act as the user pressing a button. */
async function press(
    card: HeatingFailureConfigCard,
    label: string,
): Promise<void> {
    const button = buttonOf(card, label);
    if (button === undefined) {
        throw new Error(`no button labelled ${label}`);
    }
    button.click();
    await settle(card);
}

beforeEach(() => {
    defineHaControlMocks();
    if (customElements.get("vtherm-heating-failure-config") === undefined) {
        customElements.define(
            "vtherm-heating-failure-config",
            HeatingFailureConfigCard,
        );
    }
});

afterEach(() => {
    document.body.replaceChildren();
});

describe("the configuration card of a thermostat", () => {
    it("tells that the values come from the global entry", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);

        expect(textOf(card)).toContain(en["config.scope.global"]);
    });

    it("offers to personalise a thermostat in the global scope", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);

        expect(buttonOf(card, en["config.scope.enable"])).toBeDefined();
        expect(buttonOf(card, en["config.scope.disable"])).toBeUndefined();
    });

    it("offers to return to the global values in the dedicated scope", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: { ...GLOBAL_VALUES }, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);

        expect(textOf(card)).toContain(en["config.scope.dedicated"]);
        expect(buttonOf(card, en["config.scope.disable"])).toBeDefined();
        expect(buttonOf(card, en["config.scope.enable"])).toBeUndefined();
    });

    it("makes the fields read-only while the values are global", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { disabled?: boolean } | undefined;

        expect(selector?.disabled).toBe(true);
    });

    it("makes the fields editable once the thermostat is personalised", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: { ...GLOBAL_VALUES }, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { disabled?: boolean } | undefined;

        expect(selector?.disabled).toBe(false);
    });

    it("seeds a dedicated entry with the values in force", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: undefined, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        await press(card, en["config.scope.enable"]);

        expect(server.dedicated).toEqual(GLOBAL_VALUES);
        expect(textOf(card)).toContain(en["config.scope.dedicated"]);
    });

    it("returns to the global values when the personalisation is dropped", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: { ...GLOBAL_VALUES }, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        await press(card, en["config.scope.disable"]);

        expect(server.dedicated).toBeUndefined();
        expect(textOf(card)).toContain(en["config.scope.global"]);
    });

    it("writes a changed value in one batch, and reads the result back", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: { ...GLOBAL_VALUES }, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        await change(card, en["field.heating_percent_threshold"], 0.8);
        await press(card, en["config.save"]);

        expect(server.writes).toBe(1);
        expect(server.dedicated?.["heating_percent_threshold"]).toBe(0.8);
        expect(textOf(card)).toContain(en["config.saved"]);
    });

    it("keeps the draft and marks the faulty field on a refusal", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: { ...GLOBAL_VALUES }, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        // The card converts a text to a number; an out-of-range number reaches
        // the server and is refused there, which is what this case checks.
        await change(card, en["field.heating_percent_threshold"], 4);
        await press(card, en["config.save"]);

        expect(server.writes).toBe(0);
        expect(textOf(card)).toContain(en["error.out_of_range"]);
        // The value the user typed is still shown: a refusal must not lose the
        // edit the user is in the middle of.
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { value?: unknown } | undefined;
        expect(selector?.value).toBe(4);
    });

    it("clears the refusal of a field the user corrects", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: { ...GLOBAL_VALUES }, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        await change(card, en["field.heating_percent_threshold"], 4);
        await press(card, en["config.save"]);
        expect(textOf(card)).toContain(en["error.out_of_range"]);

        await change(card, en["field.heating_percent_threshold"], 0.7);

        expect(textOf(card)).not.toContain(en["error.out_of_range"]);
    });

    it("drops the draft without writing anything", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: { ...GLOBAL_VALUES }, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, THERMOSTAT_ID);
        await change(card, en["field.heating_percent_threshold"], 0.9);
        await press(card, en["config.discard"]);

        expect(server.writes).toBe(0);
        expect(textOf(card)).not.toContain(en["config.dirty"]);
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { value?: unknown } | undefined;
        expect(selector?.value).toBe(0.5);
    });

    it("links to the general settings while the values are global", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);
        const link = card.shadowRoot?.querySelector("a");

        expect(link?.textContent).toContain(en["config.scope.open_global"]);
    });

    it("groups the fields under the headings the catalog defines", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: { ...GLOBAL_VALUES }, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);

        expect(textOf(card)).toContain(en["group.detection"]);
        expect(textOf(card)).toContain(en["group.thresholds"]);
    });
});

describe("the general configuration card", () => {
    it("edits the global entry and draws no scope switch", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, "");

        // The general card has no scope to leave: offering the switch would let
        // the user delete the fallback every thermostat relies on.
        expect(buttonOf(card, en["config.scope.enable"])).toBeUndefined();
        expect(buttonOf(card, en["config.scope.disable"])).toBeUndefined();
        expect(textOf(card)).toContain(en["config.scope.global"]);
    });

    it("makes the fields of the global entry editable", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: undefined, writes: 0 });

        const card = await drawCard(hass, "");
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { disabled?: boolean } | undefined;

        expect(selector?.disabled).toBe(false);
    });

    it("writes the global values", async () => {
        const hass = createFakeHass();
        const server: Server = { dedicated: undefined, writes: 0 };
        serve(hass, server);

        const card = await drawCard(hass, "");
        await change(card, en["field.heating_percent_threshold"], 0.3);
        await press(card, en["config.save"]);

        expect(server.writes).toBe(1);
        expect(textOf(card)).toContain(en["config.saved"]);
    });

    it("says so when no entry exists yet", async () => {
        const hass = createFakeHass();
        hass.setWebSocketHandler(() => ({
            thermostat: null,
            scope: "global",
            entry_id: null,
            values: {},
            fields: FIELDS,
        }));

        const card = await drawCard(hass, "");

        expect(textOf(card)).toContain(en["config.no_entry"]);
    });
});

describe("the picture of the detection window", () => {
    /** The two settings the picture draws, with the unit the card reads. */
    const WINDOW_FIELDS: readonly FieldPayload[] = [
        ...FIELDS,
        { key: "delay_minutes", kind: "integer", unit: "min" },
        { key: "temperature_delta", kind: "number", unit: "°C" },
    ];

    /** Draw the thermostat card on values that include the two settings. */
    async function drawWindow(
        values: Readonly<Record<string, unknown>>,
    ): Promise<HeatingFailureConfigCard> {
        const hass = createFakeHass();
        hass.setWebSocketHandler(() => ({
            thermostat: THERMOSTAT_ID,
            scope: "dedicated",
            entry_id: "dedicated-entry",
            values,
            fields: WINDOW_FIELDS,
        }));
        return drawCard(hass, THERMOSTAT_ID);
    }

    it("draws the delay and the expected change the settings describe", async () => {
        const card = await drawWindow({
            delay_minutes: 15,
            temperature_delta: 0.5,
            heating_percent_threshold: 0.3,
        });

        // The picture is the answer to "when does a failure get declared?": it
        // has to be drawn, and to carry the two numbers it is built from.
        expect(card.shadowRoot?.querySelector("svg")).not.toBeNull();
        expect(textOf(card)).toContain(en["diagram.title"]);
        expect(textOf(card)).toContain(en["diagram.delay"].replace("{minutes}", "15"));
        expect(textOf(card)).toContain("0.5 °C");
    });

    it("explains the picture instead of drawing it when a setting is cleared", async () => {
        // A cleared delay would draw a transition at the instant the tracking
        // starts: the note says why no picture is shown rather than invent one.
        const card = await drawWindow({ temperature_delta: 0.5 });

        expect(card.shadowRoot?.querySelector("svg")).toBeNull();
        expect(textOf(card)).toContain(en["diagram.none"]);
    });
});

describe("the example shown in an empty field", () => {
    it("passes the placeholder of the integration to the control", async () => {
        const hass = createFakeHass();
        hass.setWebSocketHandler(() => ({
            thermostat: THERMOSTAT_ID,
            scope: "dedicated",
            entry_id: "dedicated-entry",
            values: { activation_template: "" },
            fields: [
                ...FIELDS,
                {
                    key: "activation_template",
                    kind: "template",
                    placeholder: "{{ True }}",
                },
            ],
        }));

        const card = await drawCard(hass, THERMOSTAT_ID);
        const selector = selectorOf(
            card,
            en["field.activation_template"],
        ) as { placeholder?: string; selector?: unknown } | undefined;

        // The hint comes with the field description, like its bounds: the card
        // does not carry a copy of it that a newer bundle could outdate.
        expect(selector?.placeholder).toBe("{{ True }}");
        expect(selector?.selector).toMatchObject({ template: {} });
    });

    it("leaves the box without a hint when the field carries none", async () => {
        const hass = createFakeHass();
        serve(hass, { dedicated: { ...GLOBAL_VALUES }, writes: 0 });

        const card = await drawCard(hass, THERMOSTAT_ID);
        const selector = selectorOf(
            card,
            en["field.heating_percent_threshold"],
        ) as { placeholder?: string } | undefined;

        expect(selector?.placeholder).toBe("");
    });
});
