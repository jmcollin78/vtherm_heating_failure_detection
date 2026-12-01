/**
 * The diagram of the detection window.
 *
 * The picture answers the question the two settings raise together: "with this
 * delay and this expected change, when does a failure get declared?". The time
 * runs along the bottom, the temperature change since the start of the period
 * along the left, and a dashed line marks the change the detection expects. Two
 * schematic curves show a heating that works — crossing the line before the
 * delay — and a heating that does not, where the crossing never happens and the
 * failure is declared when the delay runs out.
 *
 * It is schematic: the integration cannot predict how fast a room warms. The
 * shape is a straight rise for the working case and a near-flat line for the
 * failing one, deliberately simple so that the reader compares them rather than
 * measures them.
 *
 * The picture is an inline SVG rather than a diagram of the dashboard's library:
 * those illustrate the settings of Versatile Thermostat under fixed identifiers,
 * so a plugin cannot add one of its own.
 *
 * A missing or inconsistent setting is reported rather than drawn.
 */

import { html, svg } from "lit";
import type { TemplateResult } from "lit";

import { t } from "./translations.js";

const WIDTH = 560;
const HEIGHT = 236;
const MARGIN_LEFT = 62;
const MARGIN_RIGHT = 18;
const PLOT_TOP = 16;
const PLOT_HEIGHT = 132;
const AXIS_LABEL_Y = PLOT_TOP + PLOT_HEIGHT + 18;

/** The settings the diagram draws, by config key. */
export interface DetectionWindow {
    /** How long a failure must last before it is declared, in minutes. */
    readonly delayMinutes: number;
    /** The temperature change the detection expects over that delay. */
    readonly temperatureDelta: number;
    /** The share of the cycle above which heating is observed. */
    readonly heatingThreshold: number | undefined;
}

/**
 * The settings of the diagram, or `undefined` when one is missing.
 *
 * Both values have to be readable numbers for the picture to mean anything: a
 * draft with a cleared field shows the note instead of a drawing that would no
 * longer describe the settings next to it.
 *
 * @param values - The values of the card, by config key.
 */
export function detectionWindowOf(
    values: Readonly<Record<string, unknown>>,
): DetectionWindow | undefined {
    const delay = numberOf(values["delay_minutes"]);
    const delta = numberOf(values["temperature_delta"]);
    if (delay === undefined || delta === undefined) {
        return undefined;
    }
    return {
        delayMinutes: delay,
        temperatureDelta: delta,
        heatingThreshold: numberOf(values["heating_percent_threshold"]),
    };
}

/**
 * Whether the settings describe a window the detection can apply.
 *
 * A delay of zero would declare a failure at the instant the tracking starts,
 * and a negative change would declare one before any measurement: both are
 * refused, and the note is drawn instead of a picture contradicting the rule.
 *
 * @param window - The settings of the diagram.
 */
export function isWindowConsistent(window: DetectionWindow): boolean {
    return window.delayMinutes >= 1 && window.temperatureDelta >= 0;
}

/**
 * The diagram of the detection window, drawn as an inline SVG.
 *
 * @param window - The settings of the diagram, already read from the card.
 * @param unit - The temperature unit of Home Assistant, `°C` when unknown.
 */
export function renderDetectionDiagram(
    window: DetectionWindow,
    unit: string,
): TemplateResult {
    // The x axis runs a little past the delay: the delay is what the reader
    // looks for, and a curve that stops exactly on it would hide what happens
    // after the verdict.
    const span = Math.max(window.delayMinutes * 1.45, 2);
    // The y axis holds the expected change with room above and below, so the
    // dashed line never sits on an edge.
    const maxChange = Math.max(window.temperatureDelta * 1.7, 0.2);
    const plotWidth = WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
    const plotBottom = PLOT_TOP + PLOT_HEIGHT;
    const x = (minutes: number): number => MARGIN_LEFT + (minutes / span) * plotWidth;
    const y = (change: number): number =>
        plotBottom - (change / maxChange) * PLOT_HEIGHT;

    const delay = window.delayMinutes;
    const delta = window.temperatureDelta;
    const delayX = x(delay);

    // The working heating crosses the expected change before the delay: the
    // crossing happens at about 55 % of the window, which reads as "plenty of
    // time left" without needing a number.
    const working = [
        { minutes: 0, change: 0 },
        { minutes: delay * 0.3, change: delta * 0.85 },
        { minutes: delay * 0.55, change: delta * 1.12 },
        { minutes: span, change: delta * 1.35 },
    ];
    // The failing heating barely moves: it stays under the expected change for
    // the whole window, which is exactly the condition the detection tests.
    const failing = [
        { minutes: 0, change: 0 },
        { minutes: delay * 0.5, change: delta * 0.14 },
        { minutes: delay, change: delta * 0.22 },
        { minutes: span, change: delta * 0.3 },
    ];

    const line = (points: readonly { minutes: number; change: number }[]): string =>
        points
            .map((point) => `${x(point.minutes)},${y(point.change)}`)
            .join(" ");

    return html`
        <svg
            class="detection"
            viewBox="0 0 ${WIDTH} ${HEIGHT}"
            role="img"
            aria-label=${t("diagram.title")}
        >
            ${svg`
                <rect
                    class="window"
                    x=${MARGIN_LEFT} y=${PLOT_TOP}
                    width=${delayX - MARGIN_LEFT} height=${PLOT_HEIGHT}
                />
                <line class="axis" x1=${MARGIN_LEFT} x2=${MARGIN_LEFT} y1=${PLOT_TOP} y2=${plotBottom} />
                <line class="axis" x1=${MARGIN_LEFT} x2=${MARGIN_LEFT + plotWidth} y1=${plotBottom} y2=${plotBottom} />
                <line
                    class="expected"
                    x1=${MARGIN_LEFT} x2=${MARGIN_LEFT + plotWidth}
                    y1=${y(delta)} y2=${y(delta)}
                />
                <line
                    class="delay"
                    x1=${delayX} x2=${delayX}
                    y1=${PLOT_TOP} y2=${plotBottom}
                />
                <text class="label" x=${MARGIN_LEFT - 7} y=${y(delta) + 3} text-anchor="end">
                    ${formatChange(delta, unit)}
                </text>
                <text class="label" x=${MARGIN_LEFT - 7} y=${plotBottom + 3} text-anchor="end">
                    0
                </text>
                <polyline class="curve working" points=${line(working)} />
                <polyline class="curve failing" points=${line(failing)} />
                <circle
                    class="detection"
                    cx=${delayX} cy=${y(delta * 0.22)} r="4"
                />
                <text
                    class="label detection-label"
                    x=${delayX + 8} y=${y(delta * 0.22) - 8}
                >${t("diagram.detection")}</text>
                <text class="label" x=${delayX} y=${AXIS_LABEL_Y} text-anchor="middle">
                    ${t("diagram.delay", { minutes: Math.round(delay) })}
                </text>
                <text class="label" x=${MARGIN_LEFT + plotWidth} y=${AXIS_LABEL_Y} text-anchor="end">
                    ${Math.round(span)} min
                </text>
                <text class="label" x=${MARGIN_LEFT - 7} y=${PLOT_TOP + 10} text-anchor="end">
                    ${t("diagram.axis_change")}
                </text>
            `}
            ${svg`
                <text
                    class="label"
                    x=${MARGIN_LEFT + plotWidth / 2} y=${HEIGHT - 4}
                    text-anchor="middle"
                >${t("diagram.axis_time")}</text>
            `}
        </svg>
        <div class="diagram-legend">
            <span>
                <i class="swatch expected"></i>${t("diagram.expected")}: ${formatChange(delta, unit)}
            </span>
            <span><i class="swatch working"></i>${t("diagram.normal")}</span>
            <span><i class="swatch failing"></i>${t("diagram.failure")}</span>
            <span><i class="swatch window"></i>${t("diagram.window")}</span>
        </div>
        <p class="diagram-note">${t("diagram.note")}</p>
        ${window.heatingThreshold === undefined
            ? html``
            : html`<p class="diagram-note">
                  ${t("diagram.condition", {
                      threshold: Math.round(window.heatingThreshold * 100),
                  })}
              </p>`}
    `;
}

/** The note drawn instead of the picture, when the settings cannot be read. */
export function renderDetectionNote(): TemplateResult {
    return html`<p class="diagram-note">${t("diagram.none")}</p>`;
}

/**
 * A temperature change with the unit of Home Assistant, without the decimals a
 * change of 0.5 °C does not need.
 *
 * @param value - The change, in the unit of the installation.
 * @param unit - The temperature unit of Home Assistant.
 */
function formatChange(value: number, unit: string): string {
    const rounded = Math.round(Math.abs(value) * 100) / 100;
    return `${rounded} ${unit}`;
}

/**
 * Read a number from the values of the card.
 *
 * An empty control reports `""` or `undefined`; a value stored as text by an
 * older entry is read as well, because the diagram describes the settings the
 * integration will apply, not the shape of what was sent.
 *
 * @param value - The value of the field.
 */
function numberOf(value: unknown): number | undefined {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : undefined;
    }
    if (typeof value === "string" && value.trim() !== "") {
        const parsed = Number(value.trim().replace(",", "."));
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}
