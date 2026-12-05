import { pickPrimitive } from "../primitives";
import { NumberField as BaseUiNumberField } from "./base-ui";

export type { NumberFieldProps } from "./styles";

/** Radix has no number field primitive, so the Base UI file serves both primitives. */
export const implementations = { "base-ui": BaseUiNumberField } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const NumberField = pickPrimitive(implementations);
