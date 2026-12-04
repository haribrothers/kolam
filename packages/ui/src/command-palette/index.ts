import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

export type { CommandGroupProps, CommandItemProps, CommandPaletteProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = {
  "base-ui": baseUi.CommandPalette,
  radix: radix.CommandPalette,
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const CommandPalette = pickPrimitive(implementations);
export const CommandGroup = pickPrimitive({
  "base-ui": baseUi.CommandGroup,
  radix: radix.CommandGroup,
});
export const CommandItem = pickPrimitive({
  "base-ui": baseUi.CommandItem,
  radix: radix.CommandItem,
});
