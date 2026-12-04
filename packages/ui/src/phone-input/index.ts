import { pickPrimitive } from "../primitives";
import { PhoneInput as BaseUiPhoneInput } from "./base-ui";

/** The Base UI implementation; there is no Radix variant, so Radix projects render it too. */
export const implementations = { "base-ui": BaseUiPhoneInput } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const PhoneInput = pickPrimitive(implementations);
export type { PhoneInputProps } from "./styles";
