/**
 * The configuration card, shared by the thermostat menu and the general menu.
 *
 * The dashboard does not persist the configuration of a third-party plugin: its
 * draft knows nothing about our fields, and its save action would have no
 * target. The card therefore owns its whole cycle — read, edit, discard, save —
 * and declares `save_actions: "component"` in its contributions so that no
 * footer of the dashboard is drawn under it.
 *
 * Editing is deferred: the values are copied into a local draft, and nothing is
 * written until the save action. The scope switch is the one exception, and it
 * says so in the card: it creates or removes a configuration entry, a structural
 * change a draft must not be able to undo.
 *
 * The same element serves the two contributions. `thermostatId` is empty for the
 * general card, which then edits the global entry, and a non-empty thermostat
 * identifier for the card of a thermostat. Only the thermostat card offers the
 * scope switch, because the global entry has no scope to leave.
 */

import { css, html, nothing } from "lit";
import type { TemplateResult } from "lit";

import { HeatingFailureElement } from "./base.js";
import {
    readConfig,
    saveConfig,
    setScope,
    errorCodeOf,
} from "./config-api.js";
import type { ConfigPayload, FieldPayload, Scope } from "./config-api.js";
import {
    detectionWindowOf,
    isWindowConsistent,
    renderDetectionDiagram,
    renderDetectionNote,
} from "./detection-diagram.js";
import { selectorFor } from "./fields.js";
import {
    fieldHelperKey,
    fieldLabel,
    groupsFor,
    isFieldInactive,
    isNumericKind,
} from "./keys.js";
import { t, translateOr, tryTranslate } from "./translations.js";

/** The domain of the integration, for the link to its options page. */
const DOMAIN = "vtherm_heating_failure_detection";

/** A message shown above the actions: saved, or why the last action failed. */
interface Notice {
    readonly kind: "success" | "error";
    readonly text: string;
}

/** The configuration card of the plugin. */
export class HeatingFailureConfigCard extends HeatingFailureElement {
    static override properties = {
        ...HeatingFailureElement.properties,
        thermostatId: { attribute: false, type: String },
    };

    static override styles = css`
        /* The section sits where a native configuration section sits: the same
           margin around it, and a card of the same width. The dashboard adds no
           frame around a plugin's contribution, so this element draws the
           padding that the native sections draw around theirs. */
        :host {
            display: block;
            box-sizing: border-box;
            padding: 16px;
            color: var(--primary-text-color);
        }
        /* The card uses the width of the page, up to a width that stays
           readable, as the card of a native section does. */
        ha-card {
            display: block;
            max-width: 1240px;
        }
        h2 {
            font-size: 1.125rem;
            font-weight: 500;
            margin: 0 0 4px;
        }
        h3 {
            font-size: 0.875rem;
            font-weight: 500;
            color: var(--secondary-text-color);
            margin: 16px 0 4px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        p {
            margin: 0 0 12px;
            color: var(--secondary-text-color);
        }
        .field {
            margin-bottom: 12px;
            min-width: 0;
        }
        /* The fields of a section are tiles: the grid adds columns with the
           width, and a tile is at least 300 px wide, so that a name fits on one
           line next to its control. This is the grid of the native
           configuration sections. */
        .fields {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
            column-gap: 16px;
            align-items: start;
            margin: 12px 0 0;
        }
        .advanced {
            margin: 16px 0 0;
        }
        .advanced > summary {
            cursor: pointer;
            color: var(--secondary-text-color);
            font-size: 0.875rem;
            font-weight: 500;
        }
        .error {
            color: var(--error-color);
            font-size: 0.8125rem;
            margin: 4px 0 0;
        }
        .notice {
            margin: 12px 0 0;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 0.875rem;
        }
        .notice.success {
            color: var(--success-color, var(--primary-color));
        }
        .notice.error {
            color: var(--error-color);
        }
        .actions {
            display: flex;
            gap: 8px;
            align-items: center;
        }
        .card-actions {
            /* The actions of the card sit on the right, as in the sections of
               the dashboard: the eye finds "save" where it expects it. */
            justify-content: flex-end;
            padding: 8px 16px 16px;
        }
        button {
            font: inherit;
            padding: 6px 12px;
            border-radius: 4px;
            border: 1px solid var(--divider-color);
            background: none;
            color: var(--primary-text-color);
            cursor: pointer;
        }
        button.primary {
            background: var(--primary-color);
            border-color: var(--primary-color);
            color: var(--text-primary-color, white);
        }
        button[disabled] {
            opacity: 0.5;
            cursor: default;
        }
        /* The diagram of the detection window: an inline SVG that scales with
           the width of the card, drawn with the colors of the theme. */
        .diagram {
            margin: 12px 0 4px;
        }
        .diagram svg {
            display: block;
            width: 100%;
            max-width: 560px;
            height: auto;
            overflow: visible;
        }
        .diagram .window {
            fill: var(--primary-color);
            opacity: 0.06;
        }
        .diagram .axis {
            stroke: var(--divider-color);
            stroke-width: 1;
        }
        .diagram .expected {
            stroke: var(--secondary-text-color);
            stroke-width: 1;
            stroke-dasharray: 4 3;
        }
        .diagram .delay {
            stroke: var(--warning-color, var(--secondary-text-color));
            stroke-width: 1.5;
            stroke-dasharray: 2 3;
        }
        .diagram .curve {
            fill: none;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .diagram .curve.working {
            stroke: var(--success-color, var(--primary-color));
        }
        .diagram .curve.failing {
            stroke: var(--error-color);
        }
        .diagram .detection {
            fill: var(--error-color);
        }
        .diagram .label {
            font-size: 11px;
            fill: var(--secondary-text-color);
        }
        .diagram .detection-label {
            fill: var(--error-color);
        }
        .diagram-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 6px 16px;
            font-size: 0.8125rem;
            color: var(--secondary-text-color);
        }
        .diagram-legend > span {
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .diagram-legend .swatch {
            width: 10px;
            height: 10px;
            border-radius: 2px;
            flex: 0 0 10px;
        }
        .diagram-legend .swatch.expected {
            background: repeating-linear-gradient(
                45deg,
                var(--secondary-text-color) 0 2px,
                transparent 2px 4px
            );
        }
        .diagram-legend .swatch.working {
            background: var(--success-color, var(--primary-color));
        }
        .diagram-legend .swatch.failing {
            background: var(--error-color);
        }
        .diagram-legend .swatch.window {
            background: var(--primary-color);
            opacity: 0.3;
        }
        .diagram-note {
            margin: 6px 0 0;
            font-size: 0.8125rem;
        }
    `;

    /**
     * The identifier of the configuration entry of the thermostat, empty for the
     * general card.
     */
    declare thermostatId: string;

    /** What the integration last answered, or `undefined` before the first read. */
    private _payload: ConfigPayload | undefined;

    /** The local copy being edited, by config key. */
    private _draft: Record<string, unknown> = {};

    /** The refused fields, by config key, as stable codes. */
    private _errors: Readonly<Record<string, string>> = {};

    /** The message shown above the actions. */
    private _notice: Notice | undefined;

    /** Whether a command is in flight. */
    private _busy = false;

    /** The message of a failed read, shown instead of the fields. */
    private _loadError: string | undefined;

    constructor() {
        super();
        this.thermostatId = "";
        this._payload = undefined;
        this._notice = undefined;
        this._loadError = undefined;
    }

    override connectedCallback(): void {
        super.connectedCallback();
        void this._load();
    }

    override updated(changed: Map<PropertyKey, unknown>): void {
        super.updated(changed);
        if (changed.has("hass") && this._payload === undefined) {
            void this._load();
        }
        if (changed.has("thermostatId") && this._payload !== undefined) {
            void this._load();
        }
    }

    /** Whether the card is the general one, which edits the global entry. */
    private get _isGeneral(): boolean {
        return this.thermostatId === "";
    }

    /** Whether the fields may be edited. */
    private get _readOnly(): boolean {
        if (this._payload === undefined || this._payload.entry_id === null) {
            return true;
        }
        // A thermostat whose values come from the global entry has nothing of
        // its own to edit: personalising it is the action that makes it
        // editable.
        return !this._isGeneral && this._payload.scope === "global";
    }

    /** The values the card shows. */
    private get _values(): Readonly<Record<string, unknown>> {
        return this._payload?.values ?? {};
    }

    /** The config keys that differ from the saved values. */
    private get _changes(): Record<string, unknown> {
        const changes: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(this._draft)) {
            if (value !== this._values[key]) {
                changes[key] = value;
            }
        }
        return changes;
    }

    /** Whether the draft holds unsaved changes. */
    private get _dirty(): boolean {
        return Object.keys(this._changes).length > 0;
    }

    protected override render(): TemplateResult {
        if (this.hass === undefined) {
            return html``;
        }
        if (this._loadError !== undefined) {
            return html`<ha-card>
                <div class="card-content"><p class="error">${this._loadError}</p></div>
            </ha-card>`;
        }
        const payload = this._payload;
        if (payload === undefined) {
            // The first read has not answered yet: drawing empty fields would
            // flash placeholders and let the user type into a form that is
            // about to change.
            return html``;
        }
        if (payload.entry_id === null) {
            return html`<ha-card>
                <div class="card-content">
                    <h2>${t("config.title")}</h2>
                    <p>${t("config.no_entry")}</p>
                </div>
            </ha-card>`;
        }
        // The section draws its own frame, like the configuration sections of
        // the dashboard: the dashboard adds no card around a plugin's
        // contribution.
        return html`
            <ha-card>
                <div class="card-content">
                    <h2>${t("config.title")}</h2>
                    ${this._renderScope(payload)} ${this._renderNotice()}
                    ${this._renderFields(payload)}
                    ${this._renderDiagram(payload)}
                </div>
                ${this._renderActions()}
            </ha-card>
        `;
    }

    // -----------------------------------------------------------------
    // Scope
    // -----------------------------------------------------------------

    /** Tell where the values come from, and offer the one immediate action. */
    private _renderScope(payload: ConfigPayload): TemplateResult {
        const global = payload.scope === "global";
        const explanation = t(
            global ? "config.scope.global" : "config.scope.dedicated",
        );
        // The general card edits the global entry: leaving it would remove the
        // fallback every thermostat relies on, so it offers no switch.
        if (this._isGeneral) {
            return html`
                <h3>${t("config.scope")}</h3>
                <p>${explanation}</p>
            `;
        }
        return html`
            <h3>${t("config.scope")}</h3>
            <p>${explanation}</p>
            ${global
                ? html`<p>
                      <a href="/config/integrations/integration/${DOMAIN}"
                          >${t("config.scope.open_global")}</a
                      >
                  </p>`
                : nothing}
            <p>${t("config.readonly")}</p>
            <div class="actions">
                <button
                    ?disabled=${this._busy}
                    @click=${() => this._toggleScope(payload.scope)}
                >
                    ${this._busy
                        ? t("config.scope.pending")
                        : t(
                              global
                                  ? "config.scope.enable"
                                  : "config.scope.disable",
                          )}
                </button>
            </div>
            <p>${t("config.scope.immediate")}</p>
        `;
    }

    // -----------------------------------------------------------------
    // Fields
    // -----------------------------------------------------------------

    /** Draw the fields, grouped, in the order the integration sent them. */
    private _renderFields(payload: ConfigPayload): TemplateResult {
        const byKey = new Map<string, FieldPayload>(
            payload.fields.map((field) => [field.key, field]),
        );
        const groups = groupsFor(payload.fields.map((field) => field.key));
        const fieldsFor = (group: (typeof groups)[number]) => html`
            <div class="fields">
                ${group.keys.map((key) => {
                    const field = byKey.get(key);
                    return field === undefined
                        ? nothing
                        : this._renderField(field);
                })}
            </div>
        `;
        return html`
            ${groups.map((group) =>
                group.advanced === true
                    ? html`<details class="advanced">
                          <summary>
                              ${t("config.advanced", {
                                  count: group.keys.length,
                              })}
                          </summary>
                          ${fieldsFor(group)}
                      </details>`
                    : html`<h3>${t(group.title)}</h3>${fieldsFor(group)}`,
            )}
        `;
    }

    /** Draw one field with its selector, its helper and its refusal. */
    private _renderField(field: FieldPayload): TemplateResult {
        const hass = this.hass;
        if (hass === undefined) {
            return html``;
        }
        const helper = fieldHelperKey(field.key);
        const error = this._errors[field.key];
        // A visible field whose value changes nothing is drawn disabled,
        // following the draft and not the saved values: the values are still
        // written, so an unused setting is not lost.
        const inactive = isFieldInactive(field.key, this._draft);
        // The template field shows an example in an empty box: `{{ True }}`
        // says what the field expects without a sentence of explanation.
        const placeholder = field.placeholder ?? "";
        return html`
            <div class="field">
                <ha-selector
                    .hass=${hass}
                    .selector=${selectorFor(
                        field,
                        (option) => tryTranslate(`option.${option}`) ?? option,
                    )}
                    .value=${this._draft[field.key]}
                    .label=${fieldLabel(field.key, t)}
                    .helper=${helper === undefined ? "" : t(helper)}
                    .placeholder=${placeholder}
                    .disabled=${this._readOnly || this._busy || inactive}
                    @value-changed=${(event: CustomEvent<{ value: unknown }>) =>
                        this._onFieldChanged(field, event)}
                ></ha-selector>
                ${error === undefined
                    ? nothing
                    : html`<div class="error">
                          ${translateOr(`error.${error}`, "error.unknown")}
                      </div>`}
            </div>
        `;
    }

    /**
     * Draw the window of the detection from the current draft.
     *
     * The picture follows the draft rather than the saved values, so the user
     * sees the effect of an edit before saving it. The temperature unit is read
     * from the field that carries one, and falls back to the unit of the
     * installation.
     */
    private _renderDiagram(payload: ConfigPayload): TemplateResult {
        const window = detectionWindowOf(this._draft);
        const unit =
            payload.fields.find((field) => field.key === "temperature_delta")
                ?.unit ??
            (this.hass?.config as { unit_system?: { temperature?: string } })
                ?.unit_system?.temperature ??
            "°C";
        return html`
            <h3>${t("diagram.title")}</h3>
            <div class="diagram">
                ${window === undefined || !isWindowConsistent(window)
                    ? renderDetectionNote()
                    : renderDetectionDiagram(window, unit)}
            </div>
        `;
    }

    /** Record a change in the draft. Nothing is written before the save action. */
    private _onFieldChanged(
        field: FieldPayload,
        event: CustomEvent<{ value: unknown }>,
    ): void {
        event.stopPropagation();
        this._draft = {
            ...this._draft,
            [field.key]: coerce(field, event.detail.value),
        };
        // A field the user corrects no longer shows its old refusal, and the
        // notice of the previous save no longer describes the draft.
        if (this._errors[field.key] !== undefined) {
            const next = { ...this._errors };
            delete next[field.key];
            this._errors = next;
        }
        this._notice = undefined;
        this.requestUpdate();
    }

    // -----------------------------------------------------------------
    // Actions
    // -----------------------------------------------------------------

    /** The notice, when there is one. */
    private _renderNotice(): TemplateResult | typeof nothing {
        const notice = this._notice;
        if (notice === undefined) {
            return nothing;
        }
        return html`<div class="notice ${notice.kind}">${notice.text}</div>`;
    }

    /** The actions of the card: discard, then save. */
    private _renderActions(): TemplateResult {
        const canSave = !this._readOnly && this._dirty && !this._busy;
        return html`
            <div class="card-actions actions">
                <button
                    ?disabled=${!this._dirty || this._busy}
                    @click=${() => this._discard()}
                >
                    ${t("config.discard")}
                </button>
                <button
                    class="primary"
                    ?disabled=${!canSave}
                    @click=${() => this._save()}
                >
                    ${this._busy ? t("config.saving") : t("config.save")}
                </button>
            </div>
            ${this._dirty ? html`<p>${t("config.dirty")}</p>` : nothing}
        `;
    }

    // -----------------------------------------------------------------
    // Commands
    // -----------------------------------------------------------------

    /** Read the effective values and reset the draft from them. */
    private async _load(): Promise<void> {
        const hass = this.hass;
        if (hass === undefined) {
            return;
        }
        this._loadError = undefined;
        try {
            this._apply(
                await readConfig(
                    hass,
                    this._isGeneral ? undefined : this.thermostatId,
                ),
            );
        } catch (error) {
            this._loadError = translateOr(
                `error.${errorCodeOf(error) ?? ""}`,
                "error.unknown",
            );
            this.requestUpdate();
        }
    }

    /** Adopt a payload: the saved values become the new draft. */
    private _apply(payload: ConfigPayload): void {
        this._payload = payload;
        this._draft = { ...payload.values };
        this._errors = {};
        this.requestUpdate();
    }

    /** Write the changed values, in one batch. */
    private async _save(): Promise<void> {
        const hass = this.hass;
        if (hass === undefined || this._payload === undefined) {
            return;
        }
        const changes = this._changes;
        if (Object.keys(changes).length === 0) {
            return;
        }
        this._busy = true;
        this._notice = undefined;
        this.requestUpdate();
        try {
            const result = await saveConfig(
                hass,
                this._isGeneral ? undefined : this.thermostatId,
                changes,
            );
            if (result.saved) {
                // Re-read after a successful write: the values the server now
                // holds are the truth, not the ones this card sent.
                this._apply(result);
                this._notice = { kind: "success", text: t("config.saved") };
            } else {
                // The refused batch is not written, so the draft is kept as the
                // user wrote it; only the errors are recorded, so the faulty
                // field can be corrected without losing the other edits.
                this._payload = result;
                this._errors = result.errors;
            }
        } catch (error) {
            this._notice = {
                kind: "error",
                text: translateOr(
                    `error.${errorCodeOf(error) ?? ""}`,
                    "error.unknown",
                ),
            };
        } finally {
            this._busy = false;
            this.requestUpdate();
        }
    }

    /** Drop the draft, without confirmation: nothing has been written yet. */
    private _discard(): void {
        this._draft = { ...this._values };
        this._errors = {};
        this._notice = undefined;
        this.requestUpdate();
    }

    /** Switch between the global entry and a dedicated entry, at once. */
    private async _toggleScope(current: Scope): Promise<void> {
        const hass = this.hass;
        if (hass === undefined) {
            return;
        }
        const target: Scope = current === "global" ? "dedicated" : "global";
        this._busy = true;
        this._notice = undefined;
        this.requestUpdate();
        try {
            this._apply(await setScope(hass, this.thermostatId, target));
        } catch (error) {
            this._notice = {
                kind: "error",
                text: translateOr(
                    `error.${errorCodeOf(error) ?? ""}`,
                    "error.unknown",
                ),
            };
        } finally {
            this._busy = false;
            this.requestUpdate();
        }
    }
}

// ---------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------

/**
 * Give the value of a control the type the integration validates.
 *
 * A selector reports a text for a number, and an empty text for a cleared
 * field. Sending the text would be refused as an invalid type and the error
 * would name a type the user never chose, so the conversion happens here and an
 * empty number is dropped rather than sent as `NaN`.
 */
function coerce(field: FieldPayload, value: unknown): unknown {
    if (!isNumericKind(field.kind)) {
        return value;
    }
    if (typeof value === "number") {
        return field.kind === "integer" ? Math.round(value) : value;
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (trimmed === "") {
            return undefined;
        }
        const parsed = Number(trimmed);
        if (Number.isFinite(parsed)) {
            return field.kind === "integer" ? Math.round(parsed) : parsed;
        }
    }
    return value;
}
