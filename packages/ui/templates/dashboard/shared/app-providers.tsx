"use client";

import type { ReactNode } from "react";
import { AccentStyles } from "../../../blocks/settings-01/accents";
import {
  AppearanceScript,
  defaultStorageKey,
  useAppearance,
} from "../../../blocks/settings-01/use-appearance";
import { ThemeProvider, ThemeScript } from "../../../src/theme-provider";

/**
 * What every page of the app needs: the mode, accent, density and motion this device chose on the
 * Appearance page. The scripts apply them before the first paint of a page the server sent.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useAppearance();
  return (
    <ThemeProvider>
      <ThemeScript accentStorageKey={`${defaultStorageKey}-accent`} />
      <AppearanceScript />
      <AccentStyles />
      {children}
    </ThemeProvider>
  );
}
