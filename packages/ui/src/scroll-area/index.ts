import { pickPrimitive } from "../primitives";
import { ScrollArea as BaseUiScrollArea } from "./base-ui";
import { ScrollArea as RadixScrollArea } from "./radix";

export type { ScrollAreaProps, ScrollEdges } from "./styles";
/** The edge fade, for components that scroll an element of their own. */
export { fadeAttributes, scrollAreaStyles, useScrollEdges } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiScrollArea, radix: RadixScrollArea } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const ScrollArea = pickPrimitive(implementations);
