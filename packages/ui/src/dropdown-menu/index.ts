import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = {
  "base-ui": baseUi.DropdownMenu,
  radix: radix.DropdownMenu,
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const DropdownMenu = pickPrimitive(implementations);
/** Takes `onClick` under Base UI and `onSelect` under Radix. */
export const DropdownMenuItem = pickPrimitive<
  Parameters<typeof baseUi.DropdownMenuItem>[0] & Parameters<typeof radix.DropdownMenuItem>[0]
>({
  "base-ui": baseUi.DropdownMenuItem,
  radix: radix.DropdownMenuItem,
});
export const DropdownMenuCheckboxItem = pickPrimitive({
  "base-ui": baseUi.DropdownMenuCheckboxItem,
  radix: radix.DropdownMenuCheckboxItem,
});
export const DropdownMenuRadioGroup = pickPrimitive({
  "base-ui": baseUi.DropdownMenuRadioGroup,
  radix: radix.DropdownMenuRadioGroup,
});
export const DropdownMenuRadioItem = pickPrimitive({
  "base-ui": baseUi.DropdownMenuRadioItem,
  radix: radix.DropdownMenuRadioItem,
});
export const DropdownMenuGroup = pickPrimitive({
  "base-ui": baseUi.DropdownMenuGroup,
  radix: radix.DropdownMenuGroup,
});
export const DropdownMenuSub = pickPrimitive({
  "base-ui": baseUi.DropdownMenuSub,
  radix: radix.DropdownMenuSub,
});
export const DropdownMenuSeparator = pickPrimitive({
  "base-ui": baseUi.DropdownMenuSeparator,
  radix: radix.DropdownMenuSeparator,
});
export type {
  DropdownMenuCheckboxItemProps,
  DropdownMenuGroupProps,
  DropdownMenuItemProps,
  DropdownMenuProps,
  DropdownMenuRadioGroupProps,
  DropdownMenuRadioItemProps,
  DropdownMenuSubProps,
  MenuKind,
} from "./styles";
export {
  ariaShortcut,
  dropdownMenuStyles,
  MenuContainerContext,
  MenuKindContext,
  shortcutKeys,
  useApplePlatform,
} from "./styles";
