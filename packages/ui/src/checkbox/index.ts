import { pickPrimitive } from "../primitives";
import { Checkbox as BaseUiCheckbox } from "./base-ui";
import { Checkbox as RadixCheckbox } from "./radix";

export type { CheckboxProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiCheckbox, radix: RadixCheckbox } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Checkbox = pickPrimitive(implementations);
