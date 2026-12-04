import { pickPrimitive } from "../primitives";
import { Autocomplete as BaseUiAutocomplete } from "./base-ui";

/** Base UI only: under Radix the Base UI file is used, as the CLI installs it. */
export const implementations = { "base-ui": BaseUiAutocomplete } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Autocomplete = pickPrimitive(implementations);
export type { AutocompleteProps } from "./styles";
