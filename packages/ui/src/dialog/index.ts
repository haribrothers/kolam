import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { DialogTriggerProps } from "./styles";

/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
type CustomTrigger = DialogTriggerProps & { render?: ReactElement; asChild?: boolean };

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Dialog, radix: radix.Dialog } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Dialog = pickPrimitive(implementations);
export const DialogTrigger = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.DialogTrigger,
  radix: radix.DialogTrigger,
});
export const DialogContent = pickPrimitive({
  "base-ui": baseUi.DialogContent,
  radix: radix.DialogContent,
});
export const DialogHeader = pickPrimitive({
  "base-ui": baseUi.DialogHeader,
  radix: radix.DialogHeader,
});
export const DialogTitle = pickPrimitive({
  "base-ui": baseUi.DialogTitle,
  radix: radix.DialogTitle,
});
export const DialogDescription = pickPrimitive({
  "base-ui": baseUi.DialogDescription,
  radix: radix.DialogDescription,
});
export const DialogBody = pickPrimitive({ "base-ui": baseUi.DialogBody, radix: radix.DialogBody });
export const DialogFooter = pickPrimitive({
  "base-ui": baseUi.DialogFooter,
  radix: radix.DialogFooter,
});
export const DialogClose = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.DialogClose,
  radix: radix.DialogClose,
});
export type {
  DialogContentProps,
  DialogProps,
  DialogSectionProps,
  DialogTextProps,
  DialogTriggerProps,
} from "./styles";
