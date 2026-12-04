import { pickPrimitive } from "../primitives";
import { ColorPicker as BaseUiColorPicker } from "./base-ui";
import { ColorPicker as RadixColorPicker } from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiColorPicker, radix: RadixColorPicker } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const ColorPicker = pickPrimitive(implementations);
export type { ColorPickerProps } from "./styles";
