import type { ReactElement } from "react";
import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";
import type { HoverCardTriggerProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.HoverCard, radix: radix.HoverCard } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const HoverCard = pickPrimitive(implementations);
/** A custom trigger is `render` on Base UI and `asChild` on Radix. */
export const HoverCardTrigger = pickPrimitive<
  HoverCardTriggerProps & { render?: ReactElement; asChild?: boolean }
>({
  "base-ui": baseUi.HoverCardTrigger,
  radix: radix.HoverCardTrigger,
});
export const HoverCardContent = pickPrimitive({
  "base-ui": baseUi.HoverCardContent,
  radix: radix.HoverCardContent,
});
export type { HoverCardContentProps, HoverCardProps, HoverCardTriggerProps } from "./styles";
