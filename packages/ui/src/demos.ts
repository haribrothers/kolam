"use client";

import type { ComponentType } from "react";
import { PlaceholderDemo } from "./placeholder/placeholder.demo";
import { ThemeProviderDemo } from "./theme-provider/theme-provider.demo";

/** Every component demo, by registry item name. Previews and accessibility checks read this. */
export const demos: Readonly<Record<string, ComponentType>> = {
  placeholder: PlaceholderDemo,
  "theme-provider": ThemeProviderDemo,
};
