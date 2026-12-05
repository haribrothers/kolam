import { pickPrimitive } from "../primitives";
import { Menubar as BaseUiMenubar } from "./base-ui";
import { Menubar as RadixMenubar } from "./radix";

export type { MenubarMenu, MenubarProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiMenubar, radix: RadixMenubar } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Menubar = pickPrimitive(implementations);
