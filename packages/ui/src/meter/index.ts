import { pickPrimitive } from "../primitives";
import { Meter as BaseUiMeter } from "./base-ui";

export type { MeterProps } from "./styles";

/** Base UI only: Radix projects install the same Base UI file. */
export const implementations = { "base-ui": BaseUiMeter } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Meter = pickPrimitive(implementations);
