"use client";

import { Kbd } from ".";

export function KbdDemo() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <Kbd keys={["Esc"]} data-testid="kbd-single" />
        <Kbd keys={["mod", "shift", "P"]} />
        <Kbd keys={["mod", "K"]} data-testid="kbd-search" />
      </div>
      <p className="text-sm">
        Press <Kbd keys={["mod", "K"]} /> to search
      </p>
    </div>
  );
}
