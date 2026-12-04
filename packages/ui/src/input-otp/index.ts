import { pickPrimitive } from "../primitives";
import { InputOtp as BaseUiInputOtp } from "./base-ui";
import { InputOtp as RadixInputOtp } from "./radix";

export type { InputOtpProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiInputOtp, radix: RadixInputOtp } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const InputOtp = pickPrimitive(implementations);
