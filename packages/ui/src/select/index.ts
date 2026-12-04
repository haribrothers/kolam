import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Select, radix: radix.Select } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Select = pickPrimitive(implementations);
export const SelectItem = pickPrimitive({ "base-ui": baseUi.SelectItem, radix: radix.SelectItem });
export const SelectGroup = pickPrimitive({
  "base-ui": baseUi.SelectGroup,
  radix: radix.SelectGroup,
});
export const SelectSeparator = pickPrimitive({
  "base-ui": baseUi.SelectSeparator,
  radix: radix.SelectSeparator,
});
export type { SelectGroupProps, SelectItemProps, SelectProps } from "./styles";
