import { pickPrimitive } from "../primitives";
import { Input as BaseUiInput } from "./base-ui";
import { Input as RadixInput } from "./radix";

export type { InputProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiInput, radix: RadixInput } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Input = pickPrimitive(implementations);
