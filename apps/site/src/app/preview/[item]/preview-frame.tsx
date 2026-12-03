"use client";

import { demos } from "@internal/ui/demos";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";

export function PreviewFrame({
  item,
  mode,
  theme,
  primitives,
}: {
  item: string;
  mode: "light" | "dark";
  theme: "high-contrast" | undefined;
  primitives: Primitives;
}) {
  const Demo = demos[item];
  if (!Demo) return null;
  return (
    <main
      data-mode={mode}
      data-theme={theme}
      className="min-h-screen bg-(--background) p-(--space-8) text-(--foreground)"
    >
      <h1 className="sr-only">{`${item} preview`}</h1>
      <PrimitivesProvider value={primitives}>
        <Demo />
      </PrimitivesProvider>
    </main>
  );
}
