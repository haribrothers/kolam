import { pickPrimitive } from "../primitives";
import { TimeZoneSelect as BaseUiTimeZoneSelect } from "./base-ui";

export type { TimeZoneEntry } from "./base-ui";
export { deviceTimeZone, formatUtcOffset, listTimeZones, matchesTimeZone } from "./base-ui";
export type { TimeZoneSelectProps } from "./styles";

/** Base UI only (it is built on the combobox): under Radix the Base UI file is used. */
export const implementations = { "base-ui": BaseUiTimeZoneSelect } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const TimeZoneSelect = pickPrimitive(implementations);
