"use client";

import { ThemeDemo } from "@internal/testing/theme-demo";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { previewPending } from "@/lib/preview-address";

const tiles = [
  { name: "Kolam", label: "kolam", theme: undefined, mode: "light" },
  { name: "Kolam dark", label: "kolam · dark", theme: undefined, mode: "dark" },
  { name: "Turmeric", label: "turmeric", theme: "turmeric", mode: "light" },
  { name: "Peacock", label: "peacock", theme: "peacock", mode: "light" },
  { name: "Neel", label: "indigo", theme: "indigo", mode: "light" },
  { name: "High contrast", label: "high-contrast", theme: "high-contrast", mode: "light" },
] as const;

/** A 3 × 2 grid: each tile names its theme and id and renders the same block in it. */
function Showcase({ primitives }: { primitives: Primitives }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.removeAttribute(previewPending);
    document.documentElement.setAttribute("data-mode", "light");
    document.documentElement.removeAttribute("data-theme");
    setReady(true);
  }, []);

  return (
    <main
      data-ready={ready ? "" : undefined}
      className="min-h-screen bg-background p-(--space-8) text-foreground"
    >
      <h1 className="font-semibold text-3xl">One block, six themes</h1>
      <p className="mt-2 text-muted-foreground">
        The same <code className="font-mono">theme-demo</code> fixture: Card, Input, Button, Switch,
        Avatar and Badge. The markup never changes; only the semantic tokens do.
      </p>
      <PrimitivesProvider value={primitives}>
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {tiles.map((tile) => (
            <section key={tile.name} aria-label={tile.name} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <h2 className="font-semibold">{tile.name}</h2>
                <span className="font-mono text-muted-foreground">{tile.label}</span>
              </div>
              <div
                data-testid="theme-tile"
                data-theme={tile.theme}
                data-mode={tile.mode}
                className="rounded-card border border-border bg-background p-5 text-foreground"
              >
                <ThemeDemo />
              </div>
            </section>
          ))}
        </div>
      </PrimitivesProvider>
    </main>
  );
}

function FromAddress() {
  return (
    <Showcase primitives={useSearchParams().get("primitives") === "radix" ? "radix" : "base-ui"} />
  );
}

export function ThemesShowcase() {
  return (
    <Suspense fallback={<Showcase primitives="base-ui" />}>
      <FromAddress />
    </Suspense>
  );
}
