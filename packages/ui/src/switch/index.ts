import { pickPrimitive } from "../primitives";
import { Switch as BaseUiSwitch } from "./base-ui";
import { Switch as RadixSwitch } from "./radix";

export type { SwitchProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiSwitch, radix: RadixSwitch } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Switch = pickPrimitive(implementations);
