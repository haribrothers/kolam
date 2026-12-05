import { pickPrimitive } from "../primitives";
import { DateRangePicker as BaseUiDateRangePicker } from "./base-ui";

export {
  type CompleteRange,
  countRange,
  type DateRangePickerProps,
  formatRange,
  parseRange,
  rangePresets,
} from "./styles";

/** Base UI only: under Radix the Base UI file is used, as the CLI installs it. */
export const implementations = { "base-ui": BaseUiDateRangePicker } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const DateRangePicker = pickPrimitive(implementations);
