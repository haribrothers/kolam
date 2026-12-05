import { pickPrimitive } from "../primitives";
import { DatePicker as BaseUiDatePicker } from "./base-ui";
import { DatePicker as RadixDatePicker } from "./radix";

export { type DatePickerProps, datePresets } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiDatePicker, radix: RadixDatePicker } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const DatePicker = pickPrimitive(implementations);
