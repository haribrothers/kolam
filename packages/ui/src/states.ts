import type { ComponentType } from "react";
import { PlaceholderStates } from "./placeholder/placeholder.states";
import { ThemeProviderStates } from "./theme-provider/theme-provider.states";

/** Every component's states demo, by registry item name. The states app and visual tests read this. */
export const states: Readonly<Record<string, ComponentType>> = {
  placeholder: PlaceholderStates,
  "theme-provider": ThemeProviderStates,
};
