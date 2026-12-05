import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

export type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
} from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Accordion, radix: radix.Accordion } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Accordion = pickPrimitive(implementations);
export const AccordionItem = pickPrimitive({
  "base-ui": baseUi.AccordionItem,
  radix: radix.AccordionItem,
});
export const AccordionTrigger = pickPrimitive({
  "base-ui": baseUi.AccordionTrigger,
  radix: radix.AccordionTrigger,
});
export const AccordionContent = pickPrimitive({
  "base-ui": baseUi.AccordionContent,
  radix: radix.AccordionContent,
});
