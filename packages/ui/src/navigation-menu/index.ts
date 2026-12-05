import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = {
  "base-ui": baseUi.NavigationMenu,
  radix: radix.NavigationMenu,
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const NavigationMenu = pickPrimitive(implementations);
export const NavigationMenuLink = pickPrimitive({
  "base-ui": baseUi.NavigationMenuLink,
  radix: radix.NavigationMenuLink,
});
export type { NavigationMenuItem, NavigationMenuLinkProps, NavigationMenuProps } from "./styles";
