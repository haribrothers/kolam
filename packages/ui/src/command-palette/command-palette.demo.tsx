"use client";

import { useState } from "react";
import {
  EyeIcon,
  FileIcon,
  GridIcon,
  HomeIcon,
  LinkIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
  UsersIcon,
} from "../../demo/icons";
import { Button } from "../button";
import { CommandGroup, CommandItem, CommandPalette, type CommandPaletteProps } from ".";

const pages = [
  { label: "Theme editor", icon: <SettingsIcon />, keywords: ["colours", "tokens"] },
  { label: "Themes gallery", icon: <GridIcon /> },
  { label: "Home", icon: <HomeIcon /> },
  { label: "Components", icon: <GridIcon /> },
  { label: "Blocks", icon: <GridIcon /> },
  { label: "Templates", icon: <FileIcon /> },
  { label: "Docs", icon: <FileIcon /> },
  { label: "Changelog", icon: <FileIcon /> },
  { label: "Pricing", icon: <StarIcon /> },
  { label: "Team members", icon: <UsersIcon /> },
];

export function CommandPaletteDemo(preview: Partial<CommandPaletteProps>) {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="outline" startIcon={<SearchIcon />} onClick={() => setOpen(true)}>
        Search
        <kbd className="ms-4 rounded-badge border border-border px-1 font-sans text-muted-foreground text-xs">
          ⌘K
        </kbd>
      </Button>
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {last ? `Ran: ${last}` : "Press Cmd/Ctrl + K to open the palette."}
      </p>
      <CommandPalette open={open} onOpenChange={setOpen} {...preview}>
        <CommandGroup heading="Pages">
          {pages.map((page) => (
            <CommandItem
              key={page.label}
              icon={page.icon}
              keywords={page.keywords}
              onSelect={() => setLast(page.label)}
            >
              {page.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Actions">
          <CommandItem
            icon={<EyeIcon />}
            shortcut="⌘⇧L"
            keywords={["dark", "light", "mode"]}
            onSelect={() => setLast("Toggle theme")}
          >
            Toggle theme
          </CommandItem>
          <CommandItem icon={<LinkIcon />} onSelect={() => setLast("Copy link")}>
            Copy link
          </CommandItem>
          <CommandItem icon={<UsersIcon />} disabled>
            Invite people
          </CommandItem>
        </CommandGroup>
      </CommandPalette>
    </div>
  );
}
