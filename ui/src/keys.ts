/**
 * The config keys the card draws, and how it groups them.
 *
 * The field table itself is not repeated here: the integration sends it with
 * every read, so a bounds change or a new field reaches the card without a
 * rebuild of the bundle. This module only says in which order and under which
 * heading the card shows the fields it receives, and which translation key
 * labels each one. A key the integration sends that is not listed below is
 * still drawn, under a last heading, with its raw key as the label: a card that
 * silently dropped a new setting would hide it from the user.
 */

import { isMessageKey } from "./translations.js";
import type { MessageKey } from "./translations.js";

/** A config key, as the integration declares it in `const.CONFIG_FIELDS`. */
export type ConfigKey = string;

/** The heading of the group of the fields this module does not know. */
export const MORE_GROUP_KEY = "group.more";

/**
 * A group of fields of the card.
 *
 * A group drawn as advanced settings sits in a panel that is closed at first,
 * with the number of fields it holds: those settings are set once, and opening
 * them is a deliberate act. The other groups are drawn open, in the order the
 * card draws its sections.
 */
export interface FieldGroup {
    /** The translation key of the heading. */
    readonly title: MessageKey;
    /** The config keys of the group, in display order. */
    readonly keys: readonly ConfigKey[];
    /** Whether the group is an advanced setting, closed behind a panel. */
    readonly advanced?: boolean;
}

/**
 * The groups of the card, in display order.
 *
 * The order follows the detection: the switch decides whether the thermostat is
 * watched at all, the two thresholds decide when a failure is declared, the
 * delay decides how long it must last, and the tolerance decides what counts as
 * a real temperature change. The activation template is set once for an
 * installation and is read again only when the detection does not run as
 * expected, so it sits in the advanced settings.
 */
export const FIELD_GROUPS: readonly FieldGroup[] = [
    {
        title: "group.detection",
        keys: ["enabled"],
    },
    {
        title: "group.thresholds",
        keys: ["heating_percent_threshold", "cooling_percent_threshold"],
    },
    {
        title: "group.behaviour",
        keys: ["delay_minutes", "temperature_delta"],
    },
    {
        title: "group.advanced",
        keys: ["activation_template"],
        advanced: true,
    },
];

/** The config keys that belong to a group, as a flat list. */
export const GROUPED_KEYS: readonly ConfigKey[] = FIELD_GROUPS.flatMap(
    (group) => group.keys,
);

/** The key of the switch that turns the detection on and off. */
export const ENABLED_KEY: ConfigKey = "enabled";

/**
 * The fields that only mean something while the detection is on.
 *
 * The manager reads no threshold and no delay while it is disabled, so those
 * five settings change nothing until the switch is turned back on. The switch
 * itself is deliberately absent from this list — disabling it would make the
 * feature impossible to turn back on.
 */
export const ENABLED_DEPENDENT_KEYS: readonly ConfigKey[] = [
    "heating_percent_threshold",
    "cooling_percent_threshold",
    "delay_minutes",
    "temperature_delta",
    "activation_template",
];

/**
 * The groups actually drawn, given the keys the integration sent.
 *
 * A group with no field is dropped, so a thermostat whose values predate a new
 * group does not show an empty heading. The keys the module does not know are
 * gathered under :data:`MORE_GROUP_KEY`, in the order the integration sent
 * them, and only when there is at least one.
 *
 * @param keys - The config keys the integration sent, in its own order.
 * @returns The groups to draw, in display order.
 */
export function groupsFor(keys: readonly ConfigKey[]): readonly FieldGroup[] {
    const known = new Set(keys);
    const groups: FieldGroup[] = [];
    for (const group of FIELD_GROUPS) {
        const present = group.keys.filter((key) => known.has(key));
        if (present.length > 0) {
            groups.push({ ...group, keys: present });
        }
    }
    const others = keys.filter((key) => !GROUPED_KEYS.includes(key));
    if (others.length > 0) {
        groups.push({ title: MORE_GROUP_KEY, keys: others });
    }
    return groups;
}

/**
 * The label key of a field.
 *
 * The key is built from the config key, so a field added by a newer integration
 * is labelled by the catalog when the catalog already names it, and by its raw
 * key otherwise, see {@link fieldLabel}.
 *
 * @param key - The config key of the field.
 */
export function fieldLabelKey(key: ConfigKey): string {
    return `field.${key}`;
}

/** The helper key of a field, if the catalog has one. */
export function fieldHelperKey(key: ConfigKey): MessageKey | undefined {
    const candidate = `field.${key}.helper`;
    return isMessageKey(candidate) ? candidate : undefined;
}

/**
 * The label of a field, translated when the catalog names it.
 *
 * @param key - The config key of the field.
 * @param translate - The translation function of the plugin.
 */
export function fieldLabel(
    key: ConfigKey,
    translate: (key: MessageKey) => string,
): string {
    const candidate = fieldLabelKey(key);
    return isMessageKey(candidate) ? translate(candidate) : key;
}

/** Whether a field kind holds a number. */
export function isNumericKind(kind: string): boolean {
    return kind === "number" || kind === "integer";
}

/**
 * Whether a field is inactive because its value changes nothing right now.
 *
 * A field the card greys keeps its value, and the value is still written with
 * the other ones: the card only says that it has no effect at the moment, it
 * does not erase a setting the user may want to keep for later.
 *
 * The rule reads the values as the card shows them, a draft rather than the
 * saved ones, so that turning the switch off greys the dependent fields in the
 * same gesture, without waiting for a save.
 *
 * @param key - The config key of the field.
 * @param values - The values the card currently shows, by config key.
 * @returns Whether the field has no effect with those values.
 */
export function isFieldInactive(
    key: ConfigKey,
    values: Readonly<Record<string, unknown>>,
): boolean {
    if (!ENABLED_DEPENDENT_KEYS.includes(key)) {
        return false;
    }
    // Only an explicit `false` greys: an absent value must not, the integration
    // turning the detection on by default and a card that greyed everything
    // before the first read would look broken.
    return values[ENABLED_KEY] === false;
}
