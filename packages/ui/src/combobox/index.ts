import { pickPrimitive } from "../primitives";
import { Combobox as BaseUiCombobox } from "./base-ui";

/** Base UI only: under Radix the Base UI file is used, as the CLI installs it. */
export const implementations = { "base-ui": BaseUiCombobox } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Combobox = pickPrimitive(implementations);
export type { ComboboxItem, ComboboxProps } from "./styles";
export { comboboxStyles } from "./styles";
