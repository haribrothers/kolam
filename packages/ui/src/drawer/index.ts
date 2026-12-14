import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { DrawerTriggerProps } from "./styles";

/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
type CustomTrigger = DrawerTriggerProps & { render?: ReactElement; asChild?: boolean };

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Drawer, radix: radix.Drawer } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Drawer = pickPrimitive(implementations);
export const DrawerTrigger = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.DrawerTrigger,
  radix: radix.DrawerTrigger,
});
export const DrawerContent = pickPrimitive({
  "base-ui": baseUi.DrawerContent,
  radix: radix.DrawerContent,
});
export const DrawerHeader = pickPrimitive({
  "base-ui": baseUi.DrawerHeader,
  radix: radix.DrawerHeader,
});
export const DrawerTitle = pickPrimitive({
  "base-ui": baseUi.DrawerTitle,
  radix: radix.DrawerTitle,
});
export const DrawerDescription = pickPrimitive({
  "base-ui": baseUi.DrawerDescription,
  radix: radix.DrawerDescription,
});
export const DrawerBody = pickPrimitive({ "base-ui": baseUi.DrawerBody, radix: radix.DrawerBody });
export const DrawerFooter = pickPrimitive({
  "base-ui": baseUi.DrawerFooter,
  radix: radix.DrawerFooter,
});
export const DrawerClose = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.DrawerClose,
  radix: radix.DrawerClose,
});
export type {
  DrawerContentProps,
  DrawerHeaderProps,
  DrawerProps,
  DrawerSectionProps,
  DrawerTextProps,
  DrawerTriggerProps,
} from "./styles";
