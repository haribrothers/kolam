import { pickPrimitive } from "../primitives";
import { RadioGroup as BaseUiRadioGroup, RadioGroupItem as BaseUiRadioGroupItem } from "./base-ui";
import { RadioGroup as RadixRadioGroup, RadioGroupItem as RadixRadioGroupItem } from "./radix";

export type { RadioGroupItemProps, RadioGroupProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = {
  "base-ui": { RadioGroup: BaseUiRadioGroup, RadioGroupItem: BaseUiRadioGroupItem },
  radix: { RadioGroup: RadixRadioGroup, RadioGroupItem: RadixRadioGroupItem },
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const RadioGroup = pickPrimitive({
  "base-ui": BaseUiRadioGroup,
  radix: RadixRadioGroup,
});
export const RadioGroupItem = pickPrimitive({
  "base-ui": BaseUiRadioGroupItem,
  radix: RadixRadioGroupItem,
});
