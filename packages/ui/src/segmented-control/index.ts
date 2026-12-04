import { pickPrimitive } from "../primitives";
import { SegmentedControl as BaseUiSegmentedControl } from "./base-ui";
import { SegmentedControl as RadixSegmentedControl } from "./radix";

export type { SegmentedControlOption, SegmentedControlProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = {
  "base-ui": BaseUiSegmentedControl,
  radix: RadixSegmentedControl,
} as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const SegmentedControl = pickPrimitive(implementations);
