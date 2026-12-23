"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { AccentStyles } from "../../../blocks/settings-01/accents";
import {
  AppearanceScript,
  defaultStorageKey,
  useAppearance,
} from "../../../blocks/settings-01/use-appearance";
import { AppLinks } from "../../../lib/app-links/app-links";
import { ThemeProvider, ThemeScript } from "../../../src/theme-provider";

interface App {
  /** The full address of a page of the app, such as `/customers`. */
  address: (path: string) => string;
  /** Whether the sidebar starts expanded, when the server knows from its cookie. */
  sidebarOpen: boolean | undefined;
}

const AppContext = createContext<App | null>(null);

/** The app's addresses and how its sidebar starts. Use it inside `DashboardApp`. */
export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp must be used inside DashboardApp.");
  return app;
}

export interface DashboardAppProps {
  /** Your router's way to open a page. */
  navigate: (path: string) => void;
  /** Where the app is served from, when that isn't the top of its address: `/admin`. */
  base?: string;
  /** Whether the sidebar starts expanded, as its cookie says. */
  sidebarOpen?: boolean;
  children?: ReactNode;
}

/**
 * What every page of the app sits in: links that your router follows, and the mode, accent,
 * density and motion this device chose on the Appearance page. The scripts apply those before the
 * first paint of a page the server sent.
 */
export function DashboardApp({ navigate, base = "", sidebarOpen, children }: DashboardAppProps) {
  useAppearance();
  const app = useMemo<App>(() => {
    const root = base.replace(/\/$/, "");
    return { address: (path) => (path === "/" ? root || "/" : `${root}${path}`), sidebarOpen };
  }, [base, sidebarOpen]);
  return (
    <AppContext value={app}>
      <ThemeProvider>
        <ThemeScript accentStorageKey={`${defaultStorageKey}-accent`} />
        <AppearanceScript />
        <AccentStyles />
        <AppLinks navigate={navigate} base={base}>
          {children}
        </AppLinks>
      </ThemeProvider>
    </AppContext>
  );
}
