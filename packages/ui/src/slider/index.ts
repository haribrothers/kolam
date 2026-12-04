import type { ComponentType } from "react";
import { pickPrimitive } from "../primitives";
import { Slider as BaseUiSlider } from "./base-ui";
import { Slider as RadixSlider } from "./radix";
import type { SliderProps } from "./styles";

export type { RadixSliderProps, SliderProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiSlider, radix: RadixSlider } as const;

/**
 * The implementation the surrounding PrimitivesProvider picks; demos import this. Demos pass an
 * array value, which both variants accept.
 */
export const Slider = pickPrimitive<SliderProps>(
  implementations as { "base-ui": ComponentType<SliderProps>; radix: ComponentType<SliderProps> },
);
