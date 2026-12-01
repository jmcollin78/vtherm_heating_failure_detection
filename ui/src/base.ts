/**
 * The base class of the elements of the plugin.
 *
 * Two things are the same in every element and are done here once: the `hass`
 * property is not an attribute (it is an object), and the language of the
 * dashboard is followed so that a change of language redraws the element with
 * the other catalog without a reload.
 */

import type { Hass } from "@vtherm/dashboard-sdk";
import { LitElement } from "lit";

import { translations } from "./translations.js";

/** The element every element of this plugin extends. */
export abstract class HeatingFailureElement extends LitElement {
    static override properties = {
        hass: { attribute: false },
        narrow: { attribute: false, type: Boolean },
    };

    /** The state of Home Assistant, given by the dashboard. */
    declare hass: Hass | undefined;

    /** Whether the dashboard is shown on a narrow screen. */
    declare narrow: boolean;

    constructor() {
        super();
        this.narrow = false;
    }

    override connectedCallback(): void {
        super.connectedCallback();
        this._syncLanguage();
    }

    override updated(changed: Map<PropertyKey, unknown>): void {
        super.updated(changed);
        if (changed.has("hass")) {
            this._syncLanguage();
        }
    }

    /**
     * Adopt the language of the dashboard.
     *
     * `setLanguage` is asynchronous so that a catalog declared as a lazy loader
     * is fetched, which is why the redraw waits for it.
     */
    private _syncLanguage(): void {
        const language = this.hass?.language;
        if (language === undefined || language === translations.language) {
            return;
        }
        void translations.setLanguage(language).then(() => {
            this.requestUpdate();
        });
    }
}
