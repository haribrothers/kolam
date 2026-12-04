import { pickPrimitive } from "../primitives";
import { Label as BaseUiLabel } from "./base-ui";
import { Label as RadixLabel } from "./radix";

export type { LabelProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiLabel, radix: RadixLabel } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Label = pickPrimitive(implementations);
