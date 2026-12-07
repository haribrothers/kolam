"use client";

import { Button } from "@internal/ui/components/button";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

export interface ExampleOption {
  slug: string;
  title: string;
}

interface ExampleState {
  examples: ExampleOption[];
  selected: string;
  select: (slug: string) => void;
}

const ExampleContext = createContext<ExampleState | null>(null);

export function useExample(): ExampleState {
  const state = useContext(ExampleContext);
  if (!state) throw new Error("useExample must be used inside ExampleProvider.");
  return state;
}

const hashPrefix = "#example-";

/** The example shown in the preview. It follows the URL hash, so a link can open one example. */
export function ExampleProvider({
  examples,
  children,
}: {
  examples: ExampleOption[];
  children: ReactNode;
}) {
  const first = examples[0]?.slug ?? "default";
  const [selected, setSelected] = useState(first);

  useEffect(() => {
    const fromHash = () => {
      const { hash } = window.location;
      if (!hash.startsWith(hashPrefix)) return;
      const slug = decodeURIComponent(hash.slice(hashPrefix.length));
      if (examples.some((example) => example.slug === slug)) setSelected(slug);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [examples]);

  const select = useCallback((slug: string) => {
    setSelected(slug);
    window.history.replaceState(null, "", `${hashPrefix}${slug}`);
    document.getElementById("preview")?.scrollIntoView({ block: "start" });
  }, []);

  return <ExampleContext value={{ examples, selected, select }}>{children}</ExampleContext>;
}

/** The Examples section: one button per demo file; the chosen one is pressed. */
export function ExamplesList() {
  const { examples, selected, select } = useExample();
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3" aria-label="Examples">
      {examples.map((example) => (
        <li key={example.slug}>
          <Button
            variant="outline"
            aria-pressed={selected === example.slug}
            onClick={() => select(example.slug)}
            className="w-full justify-start aria-pressed:border-foreground aria-pressed:bg-muted"
          >
            {example.title}
          </Button>
        </li>
      ))}
    </ul>
  );
}
