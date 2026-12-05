import { pickPrimitive } from "../primitives";
import { Tooltip as BaseUiTooltip } from "./base-ui";
import { Tooltip as RadixTooltip } from "./radix";

export type { TooltipProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiTooltip, radix: RadixTooltip } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Tooltip = pickPrimitive(implementations);
