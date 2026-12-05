import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { AlertDialogTriggerProps } from "./styles";

/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
type CustomTrigger = AlertDialogTriggerProps & { render?: ReactElement; asChild?: boolean };

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.AlertDialog, radix: radix.AlertDialog } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const AlertDialog = pickPrimitive(implementations);
export const AlertDialogTrigger = pickPrimitive<CustomTrigger>({
  "base-ui": baseUi.AlertDialogTrigger,
  radix: radix.AlertDialogTrigger,
});
export const AlertDialogContent = pickPrimitive({
  "base-ui": baseUi.AlertDialogContent,
  radix: radix.AlertDialogContent,
});
export const AlertDialogHeader = pickPrimitive({
  "base-ui": baseUi.AlertDialogHeader,
  radix: radix.AlertDialogHeader,
});
export const AlertDialogTitle = pickPrimitive({
  "base-ui": baseUi.AlertDialogTitle,
  radix: radix.AlertDialogTitle,
});
export const AlertDialogDescription = pickPrimitive({
  "base-ui": baseUi.AlertDialogDescription,
  radix: radix.AlertDialogDescription,
});
export const AlertDialogFooter = pickPrimitive({
  "base-ui": baseUi.AlertDialogFooter,
  radix: radix.AlertDialogFooter,
});
export const AlertDialogCancel = pickPrimitive({
  "base-ui": baseUi.AlertDialogCancel,
  radix: radix.AlertDialogCancel,
});
export const AlertDialogAction = pickPrimitive({
  "base-ui": baseUi.AlertDialogAction,
  radix: radix.AlertDialogAction,
});
export type {
  AlertDialogButtonProps,
  AlertDialogProps,
  AlertDialogSectionProps,
  AlertDialogTextProps,
  AlertDialogTriggerProps,
} from "./styles";
