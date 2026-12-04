import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

export type {
  ToolbarButtonProps,
  ToolbarProps,
  ToolbarSeparatorProps,
  ToolbarToggleGroupProps,
  ToolbarToggleProps,
} from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Toolbar, radix: radix.Toolbar } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Toolbar = pickPrimitive(implementations);
export const ToolbarButton = pickPrimitive({
  "base-ui": baseUi.ToolbarButton,
  radix: radix.ToolbarButton,
});
export const ToolbarToggle = pickPrimitive({
  "base-ui": baseUi.ToolbarToggle,
  radix: radix.ToolbarToggle,
});
export const ToolbarToggleGroup = pickPrimitive({
  "base-ui": baseUi.ToolbarToggleGroup,
  radix: radix.ToolbarToggleGroup,
});
export const ToolbarSeparator = pickPrimitive({
  "base-ui": baseUi.ToolbarSeparator,
  radix: radix.ToolbarSeparator,
});
