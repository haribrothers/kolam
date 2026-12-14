"use client";

import { CommandGroup, CommandItem, CommandPalette } from "@internal/ui/components/command-palette";
import { Icon } from "@internal/ui/components/icon";
import { Kbd } from "@internal/ui/components/kbd";
import { useRef } from "react";
import type { BentoTile } from "../content";
import { type Beat, typing, useLoop } from "../motion";
import { Tile } from "./tile";

interface PaletteState {
  query: string;
  ran: boolean;
}

/**
 * The palette's task: "theme" is typed, the rows that don't match close up and the first match
 * is highlighted; Enter runs "Switch to dark theme" and the palette turns dark.
 */
export const paletteScript = {
  initial: { query: "", ran: false },
  finished: { query: "theme", ran: true },
  length: 10_000,
  beats: [
    ...typing<PaletteState>("query", "theme", 700, 110),
    { at: 2300, key: "Enter" },
    { at: 2400, set: { ran: true } },
  ] satisfies Beat<PaletteState>[],
};

/**
 * The command palette tile: the real Command palette, inline, searched and run by the script.
 * Running the command turns the palette to the dark mode it names.
 */
export function PaletteTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, paletteScript);
  const { query, ran } = frame.state;
  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="xl:col-span-4"
      pictureClassName="max-md:h-[19rem]"
    >
      <div
        data-slot="palette-ground"
        data-mode={ran ? "dark" : "light"}
        className="absolute start-6 top-6 w-[26.25rem] text-foreground transition-colors duration-(--duration-slow) ease-standard"
      >
        {/* Remounted with each key, so the search shows the text typed so far. */}
        <CommandPalette
          key={query}
          variant="inline"
          shortcut={false}
          defaultQuery={query}
          placeholder="Search or run a command"
          className="[&_[data-slot=command-palette-footer]]:hidden"
        >
          <CommandGroup heading={query ? "Commands" : "Suggestions"}>
            <CommandItem
              icon={<Icon name={ran ? "sun" : "moon"} />}
              keywords={["theme", "dark", "light", "mode"]}
              shortcut="⇧⌘L"
            >
              {ran ? "Switch to light theme" : "Switch to dark theme"}
            </CommandItem>
            <CommandItem icon={<Icon name="file" />}>Open the docs</CommandItem>
            <CommandItem icon={<Icon name="palette" />}>Browse themes</CommandItem>
            <CommandItem icon={<Icon name="copy" />}>Copy theme command</CommandItem>
          </CommandGroup>
        </CommandPalette>
      </div>
      {frame.key ? (
        <span
          key={frame.key.count}
          data-slot="tile-key"
          className="home-key absolute end-5 bottom-5 z-20"
        >
          <Kbd keys={[frame.key.name]} />
        </span>
      ) : null}
    </Tile>
  );
}
