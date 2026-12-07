"use client";

import dynamic from "next/dynamic";
import type { PlaygroundManifest } from "@/lib/playground/manifest";
import { sandboxName } from "@/lib/playground/sandbox";

/** The page's frame while the playground's code loads: the same header and footer, no controls. */
function PlaygroundSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex h-13 shrink-0 items-center gap-3 border-border border-b ps-4 pe-3">
        <h1 className="flex items-baseline gap-2 text-sm">
          <span className="font-semibold">Playground</span>
          <span className="text-muted-foreground max-sm:hidden">/ {sandboxName}</span>
        </h1>
      </header>
      <main className="flex min-h-0 flex-1 items-center justify-center bg-backdrop-sample">
        <p role="status" className="text-muted-foreground text-sm">
          Loading the playground…
        </p>
      </main>
      <footer className="flex h-7 shrink-0 items-center gap-4 border-border border-t px-4 text-muted-foreground text-xs">
        <span className="ms-auto sm:ms-0">Vite + React 19 · Tailwind CSS 4</span>
      </footer>
    </div>
  );
}

// The editor, the bundler client and the StackBlitz SDK load only here, after the page shows, so
// no other page carries them.
const Playground = dynamic(() => import("./playground").then((module) => module.Playground), {
  ssr: false,
  loading: PlaygroundSkeleton,
});

export function PlaygroundLoader({ manifest }: { manifest: PlaygroundManifest }) {
  return <Playground manifest={manifest} />;
}
