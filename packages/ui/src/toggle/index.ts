import { pickPrimitive } from "../primitives";
import { Toggle as BaseUiToggle } from "./base-ui";
import { Toggle as RadixToggle } from "./radix";

export type { ToggleProps } from "./styles";
export { toggleStyles } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiToggle, radix: RadixToggle } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Toggle = pickPrimitive(implementations);
