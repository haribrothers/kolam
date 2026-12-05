import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

export type {
  CollapsibleContentProps,
  CollapsibleProps,
  CollapsibleTriggerProps,
} from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Collapsible, radix: radix.Collapsible } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Collapsible = pickPrimitive(implementations);
export const CollapsibleTrigger = pickPrimitive({
  "base-ui": baseUi.CollapsibleTrigger,
  radix: radix.CollapsibleTrigger,
});
export const CollapsibleContent = pickPrimitive({
  "base-ui": baseUi.CollapsibleContent,
  radix: radix.CollapsibleContent,
});
