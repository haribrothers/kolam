"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FilterChips } from "@/components/site-pages/filter-chips";
import { InlineCode, PageHeading } from "@/components/site-pages/page-heading";
import {
  durationMs,
  filterPresets,
  type GalleryPreset,
  galleryPresets,
  type PresetFilter,
  presetFilters,
  presetGroupTitles,
} from "@/lib/motion-gallery";
import { firstPresetHref, presetHref } from "@/lib/preset-page";
import { PresetShape } from "./preset-shapes";
import "@kolamui/motion/styles.css";

/** How long an exit preset's shape stays gone before it shows again. */
const exitPause = durationMs(tokens, "duration-tick");

/**
 * True while the element is on screen. A card scrolled away stops its preview, so nothing plays
 * off screen.
 */
function useOnScreen(element: { current: Element | null }): boolean {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(Boolean(entry?.isIntersecting)),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [element]);
  return onScreen;
}

/**
 * One preset: its preview plays once when the card is hovered or focused (a loop plays for as long
 * as it is), and the card opens the preset's page. Preset pages list related presets with it too.
 */
export function PresetCard({ preset }: { preset: GalleryPreset }) {
  const card = useRef<HTMLAnchorElement>(null);
  const onScreen = useOnScreen(card);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [play, setPlay] = useState(0);
  const [resting, setResting] = useState(true);
  const active = (hovered || focused) && onScreen;

  // Each time the card becomes active the preview plays from the start.
  useEffect(() => {
    if (!active) {
      if (preset.loops || !onScreen) setResting(true);
      return;
    }
    setResting(false);
    setPlay((count) => count + 1);
  }, [active, onScreen, preset.loops]);

  // An exit leaves the shape hidden; it comes back after a moment, ready to play again.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onAnimationEnd = () => {
    if (preset.group !== "exit") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResting(true), exitPause);
  };

  return (
    <li className="flex">
      <Link
        ref={card}
        href={presetHref(preset.name)}
        prefetch={false}
        data-testid="preset-card"
        data-preset={preset.name}
        data-playing={active ? "" : undefined}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input ${focusRing}`}
      >
        <div
          aria-hidden="true"
          data-slot="preset-stage"
          className="flex h-32 items-center justify-center border-border border-b bg-background-sunken"
        >
          <PresetShape
            preset={preset.name}
            playing={!resting}
            play={play}
            onAnimationEnd={onAnimationEnd}
          />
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
 * The "Motion presets" page: every built-in preset as a card that plays on hover or focus,
 * filtered by group, each opening its page.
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
            Every preset uses Kolam’s motion tokens, so it matches the components. Pass the name to{" "}
            <InlineCode>{"<Motion preset>"}</InlineCode>, and an exit preset to{" "}
            <InlineCode>exit</InlineCode>.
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
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((preset) => (
          <PresetCard key={preset.name} preset={preset} />
        ))}
      </ul>
    </div>
  );
}
