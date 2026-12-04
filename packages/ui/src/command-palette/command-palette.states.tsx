"use client";

import type { ReactNode } from "react";
import { EyeIcon, GridIcon, SettingsIcon } from "../../demo/icons";
import { CommandGroup, CommandItem, CommandPalette } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex min-h-72 items-center justify-center">{children}</div>
    </section>
  );
}

const commands = (
  <>
    <CommandGroup heading="Pages">
      <CommandItem icon={<SettingsIcon />}>Theme editor</CommandItem>
      <CommandItem icon={<GridIcon />}>Themes gallery</CommandItem>
    </CommandGroup>
    <CommandGroup heading="Actions">
      <CommandItem icon={<EyeIcon />} shortcut="⌘⇧L">
        Toggle theme
      </CommandItem>
    </CommandGroup>
  </>
);

/** Every state on the Command palette sheet: open with results, and no results. */
export function CommandPaletteStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="open">
        <CommandPalette variant="inline" defaultQuery="the">
          {commands}
        </CommandPalette>
      </Panel>
      <Panel label="no results">
        <CommandPalette variant="inline" defaultQuery="zebra">
          {commands}
        </CommandPalette>
      </Panel>
      <Panel label="empty search">
        <CommandPalette variant="inline">{commands}</CommandPalette>
      </Panel>
    </div>
  );
}
