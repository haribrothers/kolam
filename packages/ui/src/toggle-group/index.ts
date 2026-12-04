import { pickPrimitive } from "../primitives";
import {
  ToggleGroup as BaseUiToggleGroup,
  ToggleGroupItem as BaseUiToggleGroupItem,
} from "./base-ui";
import { ToggleGroup as RadixToggleGroup, ToggleGroupItem as RadixToggleGroupItem } from "./radix";

export type { ToggleGroupItemProps, ToggleGroupProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiToggleGroup, radix: RadixToggleGroup } as const;
export const itemImplementations = {
  "base-ui": BaseUiToggleGroupItem,
  radix: RadixToggleGroupItem,
} as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import these. */
export const ToggleGroup = pickPrimitive(implementations);
export const ToggleGroupItem = pickPrimitive(itemImplementations);
