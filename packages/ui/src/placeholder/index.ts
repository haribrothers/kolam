import { pickPrimitive } from "../primitives";
import { Placeholder as BaseUiPlaceholder } from "./base-ui";
import { Placeholder as RadixPlaceholder } from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiPlaceholder, radix: RadixPlaceholder } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Placeholder = pickPrimitive(implementations);
