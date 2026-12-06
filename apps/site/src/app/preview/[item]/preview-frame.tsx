"use client";

import { demos } from "@internal/ui/demos";
import { examples } from "@internal/ui/examples";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { states } from "@internal/ui/states";
import { useEffect, useState } from "react";

export function PreviewFrame({
  item,
  mode,
  theme,
  primitives,
  view = "demo",
  example,
}: {
  item: string;
  mode: "light" | "dark";
  theme: string | undefined;
  primitives: Primitives;
  view?: "demo" | "states";
  /** One of the item's extra examples, or `all-variants`; the main demo when missing or unknown. */
  example?: string | undefined;
}) {
  // The docs page's "All variants" example is the component's states sheet.
  const Demo =
    view === "states" || example === "all-variants"
      ? states[item]
      : ((example ? examples[item]?.[example] : undefined) ?? demos[item]);
  const [ready, setReady] = useState(false);

  // Popups render at the end of <body>, outside <main>, so the mode and theme go on <html> too.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-mode", mode);
    if (theme) html.setAttribute("data-theme", theme);
    else html.removeAttribute("data-theme");
    setReady(true);
  }, [mode, theme]);

  if (!Demo) return null;
  return (
    <main
      data-mode={mode}
      data-theme={theme}
      data-ready={ready ? "" : undefined}
      // Named, so the frame's main landmark stays distinct from the page around a docs preview.
      aria-labelledby="preview-title"
      className="min-h-screen bg-(--background) p-(--space-8) text-(--foreground)"
    >
      <h1 id="preview-title" className="sr-only">
        {view === "states" ? `${item} states` : `${item} preview`}
      </h1>
      <PrimitivesProvider value={primitives}>
        <Demo />
      </PrimitivesProvider>
    </main>
  );
}
