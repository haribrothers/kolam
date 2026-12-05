import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { SheetTriggerProps } from "./styles";

/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
type CustomTrigger = SheetTriggerProps & { render?: ReactElement; asChild?: boolean };

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Sheet, radix: radix.Sheet } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Sheet = pickPrimitive(implementations);
export const SheetTrigger = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.SheetTrigger,
  radix: radix.SheetTrigger,
});
export const SheetContent = pickPrimitive({
  "base-ui": baseUi.SheetContent,
  radix: radix.SheetContent,
});
export const SheetHeader = pickPrimitive({
  "base-ui": baseUi.SheetHeader,
  radix: radix.SheetHeader,
});
export const SheetTitle = pickPrimitive({ "base-ui": baseUi.SheetTitle, radix: radix.SheetTitle });
export const SheetDescription = pickPrimitive({
  "base-ui": baseUi.SheetDescription,
  radix: radix.SheetDescription,
});
export const SheetBody = pickPrimitive({ "base-ui": baseUi.SheetBody, radix: radix.SheetBody });
export const SheetFooter = pickPrimitive({
  "base-ui": baseUi.SheetFooter,
  radix: radix.SheetFooter,
});
export const SheetClose = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.SheetClose,
  radix: radix.SheetClose,
});
export type {
  SheetContentProps,
  SheetProps,
  SheetSectionProps,
  SheetTextProps,
  SheetTriggerProps,
} from "./styles";
