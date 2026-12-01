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

/** The tracking attributes the manager publishes, one per failure type. */
export const HEATING_TRACKING_ATTRIBUTE = "heating_tracking";
export const COOLING_TRACKING_ATTRIBUTE = "cooling_tracking";

/** The delay the manager applies, in minutes. */
export const DELAY_MINUTES_ATTRIBUTE = "detection_delay_min";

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

/**
 * The state of one tracking period, as the manager publishes it.
 *
 * The manager starts a period when the power condition for a failure type is
 * met, and concludes when the delay has elapsed. The card shows that period so
 * that a user can tell "watching" from "nothing happening": the two look
 * identical otherwise, and a failure would seem to appear from nowhere.
 */
export interface TrackingState {
    /** Whether a period is running for this failure type. */
    readonly isTracking: boolean;
    /** The time left before the detection concludes, in minutes. */
    readonly remainingMinutes: number | undefined;
    /** The time already spent watching, in minutes. */
    readonly elapsedMinutes: number | undefined;
}

/** No tracking period: the shape returned when the attribute is absent. */
const NOT_TRACKING: TrackingState = {
    isTracking: false,
    remainingMinutes: undefined,
    elapsedMinutes: undefined,
};

/** Read one finite number from an attribute record, or `undefined`. */
function numberOf(
    record: Readonly<Record<string, unknown>> | undefined,
    key: string,
): number | undefined {
    const value = record?.[key];
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/**
 * The tracking period of one failure type.
 *
 * The manager publishes `heating_tracking` and `cooling_tracking` as objects
 * carrying `is_tracking`, `remaining_time_min` and `elapsed_time_min`. An
 * attribute that is missing or malformed is reported as not tracking rather
 * than guessed: a card that invented a running period would announce a failure
 * that nobody is watching for.
 *
 * @param attributes - The published attributes of the manager.
 * @param key - The attribute of the failure type.
 */
function trackingOf(
    attributes: Readonly<Record<string, unknown>> | undefined,
    key: string,
): TrackingState {
    const tracking = attributes?.[key];
    if (typeof tracking !== "object" || tracking === null) {
        return NOT_TRACKING;
    }
    const record = tracking as Readonly<Record<string, unknown>>;
    if (record["is_tracking"] !== true) {
        return NOT_TRACKING;
    }
    return {
        isTracking: true,
        remainingMinutes: numberOf(record, "remaining_time_min"),
        elapsedMinutes: numberOf(record, "elapsed_time_min"),
    };
}

/** The tracking period of the heating failure detection. */
export function heatingTrackingOf(
    hass: Hass,
    thermostatId: string,
): TrackingState {
    return trackingOf(
        managerAttributes(hass, thermostatId),
        HEATING_TRACKING_ATTRIBUTE,
    );
}

/** The tracking period of the cooling failure detection. */
export function coolingTrackingOf(
    hass: Hass,
    thermostatId: string,
): TrackingState {
    return trackingOf(
        managerAttributes(hass, thermostatId),
        COOLING_TRACKING_ATTRIBUTE,
    );
}

/**
 * The tracking period that is running, if any.
 *
 * The two periods are exclusive in practice: the manager only watches heating
 * while it heats and cooling while it cools. If both claim to run — a stale
 * attribute after a reload — the heating one is reported, matching the order in
 * which the failure state is read.
 */
export function activeTrackingOf(
    hass: Hass,
    thermostatId: string,
): TrackingState {
    const heating = heatingTrackingOf(hass, thermostatId);
    if (heating.isTracking) {
        return heating;
    }
    return coolingTrackingOf(hass, thermostatId);
}

/**
 * Whether the detection currently watches the heating, the cooling, or neither.
 *
 * It reads the running tracking period rather than the HVAC mode of the
 * thermostat: the period is started by the detection itself, at the one moment
 * the power condition it tests is met, so it is the exact answer to "what is
 * being watched now". A thermostat in `heat` mode whose power is below the
 * threshold watches nothing, and saying otherwise would be wrong.
 */
export type WatchState = "heating" | "cooling" | "none";

/** What the detection watches right now. */
export function watchStateOf(hass: Hass, thermostatId: string): WatchState {
    const attributes = managerAttributes(hass, thermostatId);
    if (attributes === undefined) {
        return "none";
    }
    if (trackingOf(attributes, HEATING_TRACKING_ATTRIBUTE).isTracking) {
        return "heating";
    }
    if (trackingOf(attributes, COOLING_TRACKING_ATTRIBUTE).isTracking) {
        return "cooling";
    }
    return "none";
}

/**
 * The detection delay the manager applies, in minutes.
 *
 * It is the configured delay, published on the manager: the widget shows a
 * countdown against it, so a reader can tell "two minutes left out of fifteen"
 * from "two minutes left out of ninety". It is `undefined` when the attribute is
 * absent, in which case the widget shows the countdown without a reference
 * rather than inventing one.
 */
export function detectionDelayOf(
    hass: Hass,
    thermostatId: string,
): number | undefined {
    return numberOf(managerAttributes(hass, thermostatId), DELAY_MINUTES_ATTRIBUTE);
}
