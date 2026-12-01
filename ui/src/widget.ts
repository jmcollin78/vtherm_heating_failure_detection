/**
 * The widget of the overview of a thermostat: the state of the failure
 * detection.
 *
 * The widget is read-only. It answers the one question the thermostat's overview
 * asks: is something wrong with the heating of this room? It shows the heating
 * failure, the cooling failure, a healthy state, or an unconfigured state, and
 * offers no control: the settings are edited in the configuration page, which is
 * the only place that writes them.
 */

import type { ThermostatProps } from "@vtherm/dashboard-sdk";
import { css, html, nothing } from "lit";
import type { TemplateResult } from "lit";

import { HeatingFailureElement } from "./base.js";
import {
    activeTrackingOf,
    detectionDelayOf,
    failureStateOf,
    isDetectedThermostat,
    watchStateOf,
} from "./entities.js";
import type { FailureState, WatchState } from "./entities.js";
import { t } from "./translations.js";
import type { MessageKey } from "./translations.js";

/** The translation key of each state the widget can present. */
const STATE_KEYS: Readonly<Record<FailureState, MessageKey>> = {
    heating: "widget.heating",
    cooling: "widget.cooling",
    healthy: "widget.healthy",
    unconfigured: "widget.unconfigured",
};

/** The icon of each state, from the icon set of Home Assistant. */
const STATE_ICONS: Readonly<Record<FailureState, string>> = {
    heating: "mdi:radiator-off",
    cooling: "mdi:snowflake-off",
    healthy: "mdi:radiator",
    unconfigured: "mdi:help-circle-outline",
};

/** The translation key of each thing the detection can watch. */
const WATCH_KEYS: Readonly<Record<WatchState, MessageKey>> = {
    heating: "widget.watch.heating",
    cooling: "widget.watch.cooling",
    none: "widget.watch.none",
};

/** The widget of the failure detection of one thermostat. */
export class HeatingFailureWidget extends HeatingFailureElement {
    static override properties = {
        ...HeatingFailureElement.properties,
        thermostatId: { attribute: false, type: String },
    };

    static override styles = css`
        /* The dashboard draws the card around a widget: this element only adds
           the padding of that card, so that the title of the widget sits at the
           same distance from the border as the title of a native one. */
        :host {
            display: block;
            box-sizing: border-box;
            padding: 16px;
            color: var(--primary-text-color);
        }
        h2 {
            font-size: 1rem;
            font-weight: 500;
            margin: 0 0 8px;
        }
        .state {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.95rem;
        }
        .state.problem {
            color: var(--error-color);
        }
        .state.healthy {
            color: var(--success-color, var(--primary-color));
        }
        .state.unconfigured {
            color: var(--secondary-text-color);
        }
        ha-icon {
            --mdc-icon-size: 20px;
        }
        dl {
            display: grid;
            grid-template-columns: max-content 1fr;
            gap: 4px 12px;
            margin: 8px 0 0;
        }
        dt {
            color: var(--secondary-text-color);
        }
        dd {
            margin: 0;
            text-align: right;
        }
    `;

    /** The identifier of the configuration entry of the thermostat. */
    declare thermostatId: string;

    constructor() {
        super();
        this.thermostatId = "";
    }

    protected override render(): TemplateResult {
        const hass = this.hass;
        if (hass === undefined || this.thermostatId === "") {
            return html``;
        }
        if (!isDetectedThermostat(hass, this.thermostatId)) {
            return html`<p class="state unconfigured">
                ${t("widget.unconfigured")}
            </p>`;
        }

        const state = failureStateOf(hass, this.thermostatId);
        const watch = watchStateOf(hass, this.thermostatId);
        return html`
            <h2>${t("widget.title")}</h2>
            ${this._renderState(state)}
            <dl>
                ${this._entry(
                    t("widget.heating"),
                    this._marker(state === "heating"),
                )}
                ${this._entry(
                    t("widget.cooling"),
                    this._marker(state === "cooling"),
                )}
                ${this._entry(t("widget.watch"), t(WATCH_KEYS[watch]))}
                ${this._renderCountdown(watch)}
            </dl>
        `;
    }

    /** The headline of the state, with its icon and its severity. */
    private _renderState(state: FailureState): TemplateResult {
        return html`
            <p class="state ${state === "healthy" ? "healthy" : "problem"}">
                <ha-icon icon=${STATE_ICONS[state]}></ha-icon>
                <span>${t(STATE_KEYS[state])}</span>
            </p>
        `;
    }

    /** A failure marker: active or absent, never a healthy claim on its own. */
    private _marker(active: boolean): string {
        return active ? t("widget.active") : t("widget.inactive");
    }

    /**
     * The time left before the next detection, when a period is running.
     *
     * The row is omitted rather than shown empty when nothing is watched: a
     * "—" would suggest a delay that is not counting, while the absence says
     * plainly that no verdict is pending.
     */
    private _renderCountdown(watch: WatchState): TemplateResult | typeof nothing {
        const hass = this.hass;
        if (watch === "none" || hass === undefined) {
            return nothing;
        }
        const tracking = activeTrackingOf(hass, this.thermostatId);
        const remaining = tracking.remainingMinutes;
        const delay = detectionDelayOf(hass, this.thermostatId);
        // The total delay is shown next to the remaining time when it is known:
        // "in 12 min" alone does not say whether the verdict is near or far, and
        // "in 12 min / 15 min" answers that without a second row.
        const text =
            remaining === undefined
                ? t("widget.countdown.unknown")
                : delay === undefined
                  ? t("widget.countdown", {
                        minutes: formatMinutes(remaining),
                    })
                  : t("widget.countdown.of", {
                        minutes: formatMinutes(remaining),
                        total: formatMinutes(delay),
                    });
        return html`${this._entry(t("widget.countdown.label"), text)}`;
    }

    /** One label-value pair. */
    private _entry(label: string, value: string): TemplateResult {
        return html`
            <dt>${label}</dt>
            <dd>${value}</dd>
        `;
    }
}

/**
 * A duration in minutes, rounded to the nearest whole minute.
 *
 * The manager rounds to a tenth of a minute; a card that showed `14.3 min`
 * would suggest a precision the detection does not have, while `15 min` reads
 * as the countdown a user expects. A value under a minute is kept at `1`, so a
 * pending verdict is never shown as `0 min`, which reads as finished.
 *
 * @param minutes - The remaining time, in minutes.
 */
function formatMinutes(minutes: number): number {
    return Math.max(1, Math.round(minutes));
}
