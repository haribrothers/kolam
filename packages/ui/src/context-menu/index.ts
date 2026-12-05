import { pickPrimitive } from "../primitives";
import { ContextMenu as BaseUiContextMenu } from "./base-ui";
import { ContextMenu as RadixContextMenu } from "./radix";

export type { ContextMenuProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiContextMenu, radix: RadixContextMenu } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const ContextMenu = pickPrimitive(implementations);
