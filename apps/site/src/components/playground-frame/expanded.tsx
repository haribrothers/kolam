"use client";

import { createContext, type ReactNode, useContext } from "react";
import { expandedHref } from "@/lib/live-playground/expanded";

const Expanded = createContext(false);

/** Whether the playground is on a page of its own, filling the window. */
export const useExpanded = () => useContext(Expanded);

/** The address a playground shares its setup at: the page it is on, expanded or not. */
export function useSetupPath(path: string): string {
  return useExpanded() ? expandedHref(path, "") : path;
}

/**
 * The page of an expanded playground: the window's height and width, with nothing of the site
 * around it.
 */
export function ExpandedPage({ children }: { children: ReactNode }) {
  return (
    <Expanded value={true}>
      <main data-testid="expanded-page" className="h-dvh overflow-hidden bg-background">
        {children}
      </main>
    </Expanded>
  );
}
