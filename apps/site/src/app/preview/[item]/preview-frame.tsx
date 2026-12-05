"use client";

import { demos } from "@internal/ui/demos";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { states } from "@internal/ui/states";
import { useEffect, useState } from "react";

export function PreviewFrame({
  item,
  mode,
  theme,
  primitives,
  view = "demo",
}: {
  item: string;
  mode: "light" | "dark";
  theme: "high-contrast" | undefined;
  primitives: Primitives;
  view?: "demo" | "states";
}) {
  const Demo = view === "states" ? states[item] : demos[item];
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
      className="min-h-screen bg-(--background) p-(--space-8) text-(--foreground)"
    >
      <h1 className="sr-only">{view === "states" ? `${item} states` : `${item} preview`}</h1>
      <PrimitivesProvider value={primitives}>
        <Demo />
      </PrimitivesProvider>
    </main>
  );
}
