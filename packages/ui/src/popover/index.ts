import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { PopoverCloseProps, PopoverTriggerProps } from "./styles";

/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
type Custom = { render?: ReactElement; asChild?: boolean };

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Popover, radix: radix.Popover } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Popover = pickPrimitive(implementations);
export const PopoverTrigger = pickPrimitive<PopoverTriggerProps & Custom>({
  "base-ui": baseUi.PopoverTrigger,
  radix: radix.PopoverTrigger,
});
export const PopoverContent = pickPrimitive({
  "base-ui": baseUi.PopoverContent,
  radix: radix.PopoverContent,
});
export const PopoverClose = pickPrimitive<PopoverCloseProps & Custom>({
  "base-ui": baseUi.PopoverClose,
  radix: radix.PopoverClose,
});
export type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverProps,
  PopoverTriggerProps,
} from "./styles";
