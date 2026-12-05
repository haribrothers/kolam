import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Avatar, radix: radix.Avatar } as const;
export const groupImplementations = {
  "base-ui": baseUi.AvatarGroup,
  radix: radix.AvatarGroup,
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Avatar = pickPrimitive(implementations);
export const AvatarGroup = pickPrimitive(groupImplementations);
export type { AvatarGroupProps, AvatarProps } from "./styles";
