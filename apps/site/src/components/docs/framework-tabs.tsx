"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { type GuideTab, guideTabLabels } from "@/lib/init-output";

/** Where the chosen framework is kept, so every page with framework tabs opens on it. */
export const frameworkStorageKey = "kolam-docs-framework";
const changeEvent = "kolam-docs-framework-change";

const FrameworkContext = createContext<GuideTab | null>(null);

function readChoice(): string | null {
  try {
    return window.localStorage.getItem(frameworkStorageKey);
  } catch {
    return null;
  }
}

/**
 * The framework the reader picked, shared by every set of framework tabs: on this page through an
 * event, on other pages through storage.
 */
function useFrameworkChoice(tabs: readonly GuideTab[]) {
  const first = tabs[0] ?? "manual";
  const [choice, setChoice] = useState<GuideTab>(first);
  useEffect(() => {
    const sync = () => {
      const stored = readChoice();
      setChoice(tabs.includes(stored as GuideTab) ? (stored as GuideTab) : first);
    };
    sync();
    window.addEventListener(changeEvent, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(changeEvent, sync);
      window.removeEventListener("storage", sync);
    };
  }, [tabs, first]);
  const choose = useCallback((next: GuideTab) => {
    setChoice(next);
    try {
      window.localStorage.setItem(frameworkStorageKey, next);
    } catch {
      // Storage may be off; the choice then lasts until the page closes.
    }
    window.dispatchEvent(new Event(changeEvent));
  }, []);
  return [choice, choose] as const;
}

/**
 * Framework tabs over a guide: the guide's headings are shared, and `<Framework>` blocks inside
 * it show only for the chosen framework.
 */
export function FrameworkTabs({ tabs, children }: { tabs: GuideTab[]; children: ReactNode }) {
  const [choice, choose] = useFrameworkChoice(tabs);
  return (
    <Tabs
      variant="pill"
      value={choice}
      onValueChange={(value) => choose(value as GuideTab)}
      className="my-6"
    >
      <TabsList aria-label="Framework">
        {tabs.map((tab) => (
          <TabsTab key={tab} value={tab}>
            {guideTabLabels[tab]}
          </TabsTab>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsPanel key={tab} value={tab}>
          {tab === choice ? <FrameworkContext value={tab}>{children}</FrameworkContext> : null}
        </TabsPanel>
      ))}
    </Tabs>
  );
}

/** One piece of content per framework, such as its terminal output; nothing for the others. */
export function PerFramework({ content }: { content: Partial<Record<GuideTab, ReactNode>> }) {
  const current = useContext(FrameworkContext);
  return current ? (content[current] ?? null) : null;
}

/** Content for some frameworks only: `id` lists them, separated by spaces. */
export function Framework({ id, children }: { id: string; children: ReactNode }) {
  const current = useContext(FrameworkContext);
  return current && id.split(/\s+/).includes(current) ? children : null;
}
