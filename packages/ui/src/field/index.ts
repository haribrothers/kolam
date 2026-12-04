import { pickPrimitive } from "../primitives";
import { Field as BaseUiField } from "./base-ui";
import { Field as RadixField } from "./radix";

export type { FieldProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiField, radix: RadixField } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Field = pickPrimitive(implementations);
