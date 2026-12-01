/**
 * Reading the failure detection off the states Home Assistant publishes.
 *
 * A thermostat is covered by the plugin exactly when its failure sensor exists:
 * with the exclusive resolution, the sensor is created for a thermostat covered
 * by its dedicated entry or by the global entry, and for no other. The sensor
 * joins the device of its thermostat, so `getEntryEntities` returns it under the
 * translation key of the platform, `heating_failure_state`.
 *
 * Every function here is pure and synchronous: it reads `hass.states`,
 * `hass.devices` and `hass.entities`, and never calls the server, so a
 * visibility condition can use it. Nothing is invented: a missing value stays
 * missing rather than becoming a healthy state.
 */

import { getEntryEntities } from "@vtherm/dashboard-sdk";
import type { Hass, HassState } from "@vtherm/dashboard-sdk";

/** The translation key of the failure sensor, as the platform declares it. */
export const KEY_FAILURE_SENSOR = "heating_failure_state";

/** The attribute holding the public structure of the manager. */
export const MANAGER_ATTRIBUTES_KEY = "heating_failure_detection_manager";

/** The attribute telling whether the detection is configured. */
export const CONFIGURED_ATTRIBUTE = "is_heating_failure_detection_configured";

/** The two failure states the manager publishes. */
export const HEATING_FAILURE_STATE = "heating_failure_state";
export const COOLING_FAILURE_STATE = "cooling_failure_state";

/** The state of an entity, or `undefined` when the registry holds none. */
export function stateOf(hass: Hass, entityId: string): HassState | undefined {
    return hass.states[entityId];
}

/**
 * The entities of a thermostat, or empty values when the registries are absent.
 *
 * The SDK function is pure but reads two optional registries; wrapping it here
 * keeps every caller free of a `try` of its own.
 */
function entitiesOf(
    hass: Hass,
    thermostatId: string,
): ReturnType<typeof getEntryEntities> {
    try {
        return getEntryEntities(hass, thermostatId);
    } catch {
        return {
            deviceId: undefined,
            entities: [],
            climate: undefined,
            byKey: {},
        };
    }
}

/** The `climate` entity of a thermostat, or `undefined` when it has none. */
export function climateOf(hass: Hass, thermostatId: string): string | undefined {
    return entitiesOf(hass, thermostatId).climate;
}

/** The failure sensor of a thermostat, or `undefined` when it publishes none. */
export function failureSensorOf(
    hass: Hass,
    thermostatId: string,
): string | undefined {
    return entitiesOf(hass, thermostatId).byKey[KEY_FAILURE_SENSOR];
}

/**
 * Whether the plugin covers a thermostat.
 *
 * The sensor is the only signal: it exists for a covered thermostat and for no
 * other, so the predicate is exact by construction rather than by a second
 * reading of the configuration.
 *
 * @param hass - The Home Assistant state.
 * @param thermostatId - The identifier of the config entry of the thermostat.
 */
export function isDetectedThermostat(hass: Hass, thermostatId: string): boolean {
    if (thermostatId === "") {
        return false;
    }
    return failureSensorOf(hass, thermostatId) !== undefined;
}

/** The failure state readable from a thermostat. */
export type FailureState = "heating" | "cooling" | "healthy" | "unconfigured";

/**
 * The public attributes of the manager, read from the climate entity.
 *
 * The manager publishes them on the climate rather than on the sensor, so the
 * card reads them there. A thermostat whose attributes are absent is reported
 * as unconfigured rather than as healthy: claiming health without a reading
 * would be a lie.
 */
function managerAttributes(
    hass: Hass,
    thermostatId: string,
): Readonly<Record<string, unknown>> | undefined {
    const entityId = climateOf(hass, thermostatId);
    if (entityId === undefined) {
        return undefined;
    }
    const attributes = hass.states[entityId]?.attributes;
    const manager = attributes?.[MANAGER_ATTRIBUTES_KEY];
    if (typeof manager !== "object" || manager === null) {
        return undefined;
    }
    return manager as Readonly<Record<string, unknown>>;
}

/** One attribute of the manager, as a string, or `undefined`. */
function attributeOf(
    attributes: Readonly<Record<string, unknown>> | undefined,
    key: string,
): string | undefined {
    const value = attributes?.[key];
    return typeof value === "string" ? value : undefined;
}

/**
 * The failure state of a thermostat, in the order the widget presents it.
 *
 * A heating failure is reported before a cooling one because a thermostat that
 * cannot heat is the case the plugin exists for; the two cannot be active at
 * once, the manager stopping one before it watches the other.
 */
export function failureStateOf(hass: Hass, thermostatId: string): FailureState {
    const attributes = managerAttributes(hass, thermostatId);
    if (attributes === undefined) {
        return "unconfigured";
    }
    if (attributeOf(attributes, HEATING_FAILURE_STATE) === "on") {
        return "heating";
    }
    if (attributeOf(attributes, COOLING_FAILURE_STATE) === "on") {
        return "cooling";
    }
    return "healthy";
}

/**
 * The name a thermostat is shown under.
 *
 * The name of its device first, then the friendly name of its climate, then the
 * identifier of the entry: a title is never blank.
 */
export function thermostatName(hass: Hass, thermostatId: string): string {
    const deviceId = entitiesOf(hass, thermostatId).deviceId;
    const deviceName =
        deviceId === undefined ? undefined : hass.devices?.[deviceId]?.name;
    if (typeof deviceName === "string" && deviceName !== "") {
        return deviceName;
    }
    const entityId = climateOf(hass, thermostatId);
    const friendly =
        entityId === undefined
            ? undefined
            : hass.states[entityId]?.attributes["friendly_name"];
    if (typeof friendly === "string" && friendly !== "") {
        return friendly;
    }
    return thermostatId;
}
