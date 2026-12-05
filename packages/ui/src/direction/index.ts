import { pickPrimitive } from "../primitives";
import { Direction as BaseUiDirection } from "./base-ui";
import { Direction as RadixDirection } from "./radix";

export type { DirectionProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiDirection, radix: RadixDirection } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Direction = pickPrimitive(implementations);
