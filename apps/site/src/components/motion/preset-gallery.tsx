"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import { motionPresets, useReducedMotion } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNoHover, useShown } from "@/components/scenes/visibility";
import { FilterChips } from "@/components/site-pages/filter-chips";
import { InlineCode, PageHeading } from "@/components/site-pages/page-heading";
import { startAt } from "@/lib/effects-gallery";
import {
  durationMs,
  filterPresets,
  type GalleryPreset,
  galleryPresets,
  type PresetFilter,
  playLength,
  presetFilters,
  presetGroupTitles,
  replayPause,
} from "@/lib/motion-gallery";
import { firstPresetHref, presetHref } from "@/lib/preset-page";
import { PresetScene } from "./scenes";
import "@kolamui/motion/styles.css";

/** How long an exit preset's element stays gone before it comes back. */
const exitPause = durationMs(tokens, "duration-tick");

/**
 * How a card's scene plays: not at all (its poster frame), over and over while the card is
 * hovered or focused, or once, as it scrolls into view on a screen that can't hover.
 */
type Mode = "rest" | "repeat" | "once";

/**
 * Plays the preset on the scene for `mode` and returns the play number: 0 for the poster frame,
 * then 1, 2, 3… for each play. Each play is followed by a pause on its end, and an exit preset's
 * element stays gone a moment and comes back before the next. A loop plays for as long as the
 * card is hovered or focused. Played once, the scene goes back to its poster at the end.
 */
function usePlays(preset: GalleryPreset, mode: Mode): number {
  const [play, setPlay] = useState(0);
  const length = playLength(preset, tokens);
  const exits = preset.group === "exit";
  useEffect(() => {
    if (mode === "rest") {
      setPlay(0);
      return;
    }
    let count = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const after = (ms: number, next: () => void) => {
      timer = setTimeout(next, ms);
    };
    const poster = () => setPlay(0);
    const start = () => {
      count += 1;
      setPlay(count);
      if (preset.loops) {
        if (mode === "once") after(length, poster);
        return;
      }
      if (mode === "once") return after(length + (exits ? exitPause : replayPause), poster);
      if (exits) return after(length + exitPause, comeBack);
      after(length + replayPause, start);
    };
    const comeBack = () => {
      poster();
      after(replayPause, start);
    };
    start();
    return () => clearTimeout(timer);
  }, [mode, preset.loops, length, exits]);
  return play;
}

/**
 * One preset in its scene: the poster frame at rest; hovered or focused, the preset plays over and
 * over, and the card opens the preset's page. On a screen that can't hover, the scene plays once
 * when half of it shows. With reduced motion, or off screen, it holds its poster. Preset pages
 * list related presets with it too.
 */
export function PresetCard({ preset }: { preset: GalleryPreset }) {
  const preview = useRef<HTMLDivElement>(null);
  const shown = useShown(preview, startAt);
  const reduced = useReducedMotion();
  const noHover = useNoHover();
  const [pointer, setPointer] = useState(false);
  const [focused, setFocused] = useState(false);
  const mode: Mode =
    reduced || !shown.any
      ? "rest"
      : pointer || focused
        ? "repeat"
        : noHover && shown.half
          ? "once"
          : "rest";
  const play = usePlays(preset, mode);
  const playing = mode === "repeat" || (mode === "once" && play > 0);

  return (
    <li className="flex">
      <Link
        href={presetHref(preset.name)}
        prefetch={false}
        data-testid="preset-card"
        data-preset={preset.name}
        data-playing={playing ? "" : undefined}
        onPointerEnter={(event) => setPointer(event.pointerType !== "touch")}
        onPointerLeave={() => setPointer(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input ${focusRing}`}
      >
        <div
          ref={preview}
          aria-hidden="true"
          inert
          data-slot="preset-preview"
          data-scene={preset.name}
          data-play={play}
          className="@container pointer-events-none relative aspect-[4/3] overflow-hidden border-border border-b bg-background-sunken"
        >
          {/*
           * The scene is drawn at 284 × 213 px and scaled to the card's width: tan(atan2(a, b)) is
           * a / b as a plain number, which scale needs.
           */}
          <div className="absolute top-0 left-0 h-[213px] w-[284px] origin-top-left [scale:tan(atan2(100cqw,284px))]">
            <PresetScene preset={preset.name} play={play} />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-foreground text-sm">{preset.name}</span>
            <span className="text-muted-foreground text-xs" data-slot="preset-group">
              {presetGroupTitles[preset.group]}
            </span>
          </div>
          <p className="text-muted-foreground text-sm">{preset.description}</p>
          <p className="mt-auto flex flex-wrap items-center gap-2 pt-1 font-mono text-muted-foreground text-xs">
            <span data-slot="preset-timing">{preset.timing}</span>
            {preset.depth ? (
              <Badge variant="outline" size="sm">
                3D
              </Badge>
            ) : null}
          </p>
        </div>
      </Link>
    </li>
  );
}

/**
 * The "Motion presets" page: every built-in preset as a card that shows it where it's used,
 * playing on hover or focus, filtered by group, each opening its page.
 */
export function PresetGallery() {
  const presets = useMemo(() => galleryPresets(motionPresets, tokens), []);
  const [filter, setFilter] = useState<PresetFilter>("all");
  const shown = useMemo(() => filterPresets(presets, filter), [presets, filter]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Motion presets"
        lead={
          <>
            Every preset uses Kolam’s motion tokens, so it matches the components. Hover a card to
            see it where it’s used. Pass the name to <InlineCode>{"<Motion preset>"}</InlineCode>,
            and an exit preset to <InlineCode>exit</InlineCode>.
          </>
        }
        actions={
          <Button render={<Link href={firstPresetHref} prefetch={false} />}>
            Open the playground
          </Button>
        }
      />
      <FilterChips
        label="Filter presets"
        chips={presetFilters}
        value={filter}
        onChange={setFilter}
      />
      <p className="sr-only" aria-live="polite" data-testid="preset-count">
        {shown.length === 1 ? "1 preset" : `${shown.length} presets`}
      </p>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((preset) => (
          <PresetCard key={preset.name} preset={preset} />
        ))}
      </ul>
    </div>
  );
}
