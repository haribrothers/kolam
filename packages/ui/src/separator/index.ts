import { pickPrimitive } from "../primitives";
import { Separator as BaseUiSeparator } from "./base-ui";
import { Separator as RadixSeparator } from "./radix";

export type { SeparatorProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiSeparator, radix: RadixSeparator } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Separator = pickPrimitive(implementations);
