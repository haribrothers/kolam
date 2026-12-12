"use client";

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

/** The query parameter that names the example, as in `?example=destructive-confirmation`. */
export const exampleParam = "example";

/** Links made before the query parameter named the example with a hash, `#example-<slug>`. */
const hashPrefix = "#example-";

/**
 * The example a page URL names: `?example=<slug>`, or an older `#example-<slug>` link. Undefined
 * for none or for a slug the page doesn't have.
 */
export function exampleFromUrl(url: URL, slugs: readonly string[]): string | undefined {
  const fromQuery = url.searchParams.get(exampleParam);
  const fromHash = url.hash.startsWith(hashPrefix)
    ? decodeURIComponent(url.hash.slice(hashPrefix.length))
    : null;
  const slug = fromQuery ?? fromHash;
  return slug && slugs.includes(slug) ? slug : undefined;
}

/**
 * The page URL with `slug` as its example: the first example leaves the parameter out, and an
 * older `#example-` hash goes, so the address names one example once.
 */
export function urlWithExample(url: URL, slug: string, first: string): string {
  const next = new URL(url);
  if (slug === first) next.searchParams.delete(exampleParam);
  else next.searchParams.set(exampleParam, slug);
  if (next.hash.startsWith(hashPrefix)) next.hash = "";
  return `${next.pathname}${next.search}${next.hash}`;
}

/**
 * The example shown in the preview. It follows `?example=` in the URL, so a link opens one
 * example, and picking one puts it in the URL.
 */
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
    const slugs = examples.map((example) => example.slug);
    const fromUrl = () => {
      const url = new URL(window.location.href);
      const slug = exampleFromUrl(url, slugs);
      if (!slug) return;
      setSelected(slug);
      // An older hash link reads as the query parameter from now on.
      if (url.hash.startsWith(hashPrefix)) {
        window.history.replaceState(window.history.state, "", urlWithExample(url, slug, first));
      }
    };
    fromUrl();
    window.addEventListener("hashchange", fromUrl);
    window.addEventListener("popstate", fromUrl);
    return () => {
      window.removeEventListener("hashchange", fromUrl);
      window.removeEventListener("popstate", fromUrl);
    };
  }, [examples, first]);

  const select = useCallback(
    (slug: string) => {
      setSelected(slug);
      const url = new URL(window.location.href);
      window.history.replaceState(window.history.state, "", urlWithExample(url, slug, first));
    },
    [first],
  );

  return <ExampleContext value={{ examples, selected, select }}>{children}</ExampleContext>;
}
