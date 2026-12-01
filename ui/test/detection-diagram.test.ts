/**
 * The diagram of the detection window.
 *
 * The picture is pure: it reads a set of values and returns an SVG template.
 * The cases below check what the drawing claims — the delay is marked, the
 * expected change is drawn, a missing setting is reported rather than drawn —
 * without asserting any coordinate, which the shape may move without changing
 * what it says.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defineHaControlMocks } from "@vtherm/dashboard-sdk/testing";

import {
    detectionWindowOf,
    isWindowConsistent,
    renderDetectionDiagram,
    renderDetectionNote,
} from "../src/detection-diagram.js";
import { en } from "../src/translations.js";
import { render } from "lit";

/** Draw a template into an element and return it. */
async function draw(template: unknown): Promise<HTMLElement> {
    const element = document.createElement("div");
    document.body.append(element);
    render(template as never, element);
    await Promise.resolve();
    return element;
}

beforeEach(() => {
    defineHaControlMocks();
});

afterEach(() => {
    document.body.replaceChildren();
});

describe("the settings of the diagram", () => {
    it("reads the delay and the expected change", () => {
        const window = detectionWindowOf({
            delay_minutes: 15,
            temperature_delta: 0.5,
            heating_percent_threshold: 0.9,
        });

        expect(window).toEqual({
            delayMinutes: 15,
            temperatureDelta: 0.5,
            heatingThreshold: 0.9,
        });
    });

    it("reads a value stored as text, as an older entry may hold", () => {
        const window = detectionWindowOf({
            delay_minutes: "20",
            temperature_delta: "1,0",
        });

        expect(window?.delayMinutes).toBe(20);
        expect(window?.temperatureDelta).toBe(1);
    });

    it("reports a cleared field rather than drawing an empty picture", () => {
        expect(
            detectionWindowOf({ delay_minutes: "", temperature_delta: 0.5 }),
        ).toBeUndefined();
        expect(
            detectionWindowOf({ delay_minutes: 15, temperature_delta: undefined }),
        ).toBeUndefined();
    });

    it("accepts a zero tolerance and refuses a zero delay", () => {
        expect(
            isWindowConsistent({
                delayMinutes: 15,
                temperatureDelta: 0,
                heatingThreshold: 0.9,
            }),
        ).toBe(true);
        expect(
            isWindowConsistent({
                delayMinutes: 0,
                temperatureDelta: 0.5,
                heatingThreshold: 0.9,
            }),
        ).toBe(false);
    });
});

describe("the drawing", () => {
    it("marks the delay and the expected change", async () => {
        const element = await draw(
            renderDetectionDiagram(
                {
                    delayMinutes: 15,
                    temperatureDelta: 0.5,
                    heatingThreshold: 0.9,
                },
                "°C",
            ),
        );

        const text = element.textContent ?? "";
        expect(text).toContain(en["diagram.expected"]);
        expect(text).toContain(en["diagram.normal"]);
        expect(text).toContain(en["diagram.failure"]);
        // The delay label carries the configured value, not a placeholder.
        expect(text).toContain("15");
        expect(text).toContain("0.5 °C");
        // The threshold only means something when it is known.
        expect(text).toContain("90");
    });

    it("omits the threshold sentence when the threshold is unknown", async () => {
        const element = await draw(
            renderDetectionDiagram(
                {
                    delayMinutes: 15,
                    temperatureDelta: 0.5,
                    heatingThreshold: undefined,
                },
                "°C",
            ),
        );

        expect(element.textContent ?? "").not.toContain(en["diagram.condition"]);
    });

    it("draws one SVG with an accessible label", async () => {
        const element = await draw(
            renderDetectionDiagram(
                {
                    delayMinutes: 20,
                    temperatureDelta: 1,
                    heatingThreshold: 0.5,
                },
                "°C",
            ),
        );

        const svgElement = element.querySelector("svg");
        expect(svgElement).not.toBeNull();
        expect(svgElement?.getAttribute("role")).toBe("img");
        expect(svgElement?.getAttribute("aria-label")).toBe(en["diagram.title"]);
    });

    it("writes the note instead of a picture when a setting is missing", async () => {
        const element = await draw(renderDetectionNote());

        expect(element.querySelector("svg")).toBeNull();
        expect(element.textContent ?? "").toContain(en["diagram.none"]);
    });
});
