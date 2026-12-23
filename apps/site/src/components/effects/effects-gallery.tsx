"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Input } from "@internal/ui/components/input";
import { Switch } from "@internal/ui/components/switch";
import { focusRing, touchTarget } from "@internal/ui/system/control";
import { MotionConfig, useReducedMotion } from "@kolamui/motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useNoHover, useShown } from "@/components/scenes/visibility";
import { FilterChips } from "@/components/site-pages/filter-chips";
import { InlineCode } from "@/components/site-pages/page-heading";
import {
  type ComponentEffectCard,
  componentEffectCount,
  componentEffectsId,
} from "@/lib/component-effects";
import type { LibraryGallery } from "@/lib/components/library-gallery";
import { effectHref, type GalleryEffect, maxPlaying, startAt } from "@/lib/effects-gallery";
import {
  depthTags,
  elsewhereCounts,
  emptyMessage,
  type LibraryFilter,
  matchesQuery,
  noFilter,
  readFilter,
  writeFilter,
} from "@/lib/library-search";
import { presetGalleryHref } from "@/lib/motion-docs";
import {
  effectTagLabel,
  libraryFamilyId,
  libraryFamilyLabel,
  libraryItemUrl,
  libraryPages,
} from "@/lib/motion-library";
import { componentEffectScenes } from "./scenes/component-effect-scenes";
import { type GalleryScene, galleryScenes } from "./scenes/scenes";

// Only Interactions has the section, so the other two pages don't load its components.
const ComponentMoments = dynamic(() =>
  import("./component-moments").then((module) => module.ComponentMoments),
);

/** Asks to play a card's scene, or says it no longer wants to. */
type OnWants = (name: string, wants: boolean) => void;

/**
 * When a card's scene wants to play: while the card is hovered or focused, or for one pass on a
 * touch screen once half of it shows or something in it is tapped. Never off screen, and never
 * with reduced motion.
 */
function useCardPlay(name: string, scene: GalleryScene | undefined, onWants: OnWants) {
  const preview = useRef<HTMLDivElement>(null);
  const shown = useShown(preview, startAt);
  const reduced = useReducedMotion();
  const noHover = useNoHover();
  const [pointer, setPointer] = useState(false);
  const [focused, setFocused] = useState(false);
  // On a touch screen: playing its one pass after half of it scrolled into view, or after a tap.
  const [passing, setPassing] = useState(false);
  const [taps, setTaps] = useState(0);
  const plays = scene?.plays ?? 0;

  useEffect(() => {
    if (!noHover || !shown.half || plays === 0) return;
    setPassing(true);
    const timer = setTimeout(() => setPassing(false), plays);
    return () => {
      clearTimeout(timer);
      setPassing(false);
    };
  }, [noHover, shown.half, plays, taps]);

  const wants = !reduced && shown.any && (pointer || focused || passing);
  useEffect(() => onWants(name, wants), [name, wants, onWants]);
  // A filtered-out card is gone: it gives its place among the playing ones back.
  useEffect(() => () => onWants(name, false), [name, onWants]);

  return {
    preview,
    ready: noHover && shown.half && !reduced,
    /** The card's own handlers: it plays while the pointer is over it or it has focus. */
    handlers: {
      onPointerEnter: (event: { pointerType: string }) => setPointer(event.pointerType !== "touch"),
      onPointerLeave: () => setPointer(false),
      onPointerDown: (event: { pointerType: string }) => {
        if (event.pointerType === "touch") setTaps((count) => count + 1);
      },
      onFocus: () => setFocused(true),
      onBlur: (event: { currentTarget: Element; relatedTarget: EventTarget | null }) => {
        // Focus moving between the card's own controls keeps it playing.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      },
    },
  };
}

const cardStyle =
  "flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input";

const sceneStyle =
  "@container relative overflow-hidden border-border border-b bg-background-sunken";

/** The family, "3D" and "WebGL" of a card. */
function CardTags({ labels }: { labels: readonly string[] }) {
  return (
    <p className="mt-auto flex flex-wrap gap-1.5 pt-1" data-slot="effect-family">
      {labels.map((label) => (
        <Badge key={label} variant="outline" size="sm">
          {label}
        </Badge>
      ))}
    </p>
  );
}

const cardLabels = (effect: GalleryEffect) => [
  libraryFamilyLabel(effect) ?? "",
  ...depthTags.filter((tag) => effect.tags?.includes(tag)).map(effectTagLabel),
];

/**
 * An effect's or a background's card, with its scene as a picture. Its name is the link and covers
 * the whole card: a scene may hold links of its own, which can't sit inside another.
 */
function EffectCard({
  effect,
  wide,
  playing,
  onWants,
}: {
  effect: GalleryEffect;
  /** A background's card: the scene is wide, as the top of a page is. */
  wide: boolean;
  playing: boolean;
  onWants: OnWants;
}) {
  const scene = galleryScenes[effect.name];
  const { preview, handlers } = useCardPlay(effect.name, scene, onWants);

  const Scene = scene?.Scene;
  return (
    <li className="flex">
      <div
        data-testid="effect-card"
        data-effect={effect.name}
        data-playing={playing ? "" : undefined}
        {...handlers}
        className={`relative ${cardStyle} has-[a:focus-visible]:shadow-focus-ring`}
      >
        <div
          ref={preview}
          aria-hidden="true"
          inert
          data-slot="effect-preview"
          data-scene={Scene ? effect.name : undefined}
          className={`${sceneStyle} pointer-events-none ${wide ? "aspect-[4/3] sm:aspect-[16/9]" : "aspect-[4/3]"}`}
        >
          {/*
           * At rest a scene holds its poster frame: the effect's still form, its final state.
           * Hovered or focused it plays from the start, and leaving brings the poster back. A
           * scene that holds its own poster, part way through, is left to do so.
           */}
          <MotionConfig reducedMotion={playing || scene?.held ? "user" : "always"}>
            {Scene ? <Scene key={playing ? "playing" : "poster"} playing={playing} /> : null}
          </MotionConfig>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <Link
            href={effectHref(effect)}
            prefetch={false}
            className="self-start font-medium text-foreground outline-none after:absolute after:inset-0"
          >
            {effect.title}
          </Link>
          <p className="text-muted-foreground text-sm">{effect.description}</p>
          <CardTags labels={cardLabels(effect)} />
        </div>
      </div>
    </li>
  );
}

/**
 * A card on Interactions. What is in it can be used: its buttons and toggles take the pointer and
 * the keyboard, so the card itself is no link. Its name is, and the words under the scene all
 * lead there too. The scene keeps its state as it starts and stops playing.
 */
function LiveCard({
  name,
  title,
  href,
  scene,
  testId,
  playing,
  onWants,
  children,
}: {
  name: string;
  title: string;
  href: string;
  scene: GalleryScene | undefined;
  testId: string;
  playing: boolean;
  onWants: OnWants;
  children: ReactNode;
}) {
  const { preview, ready, handlers } = useCardPlay(name, scene, onWants);
  const Scene = scene?.Scene;
  return (
    <li className="flex">
      <div
        data-testid={testId}
        data-effect={name}
        data-playing={playing ? "" : undefined}
        {...handlers}
        className={cardStyle}
      >
        <div
          ref={preview}
          data-slot="effect-preview"
          data-scene={Scene ? name : undefined}
          className={`${sceneStyle} aspect-[4/3]`}
        >
          <MotionConfig reducedMotion={playing || ready ? "user" : "always"}>
            {Scene ? <Scene playing={playing} ready={ready} /> : null}
          </MotionConfig>
        </div>
        <div className="relative flex flex-1 flex-col gap-1.5 p-4">
          <Link
            href={href}
            prefetch={false}
            className="self-start font-medium text-foreground outline-none after:absolute after:inset-0 after:rounded-b-card focus-visible:after:shadow-focus-ring"
          >
            {title}
          </Link>
          {children}
        </div>
      </div>
    </li>
  );
}

/** What a component effect does, what it needs, and its tag. */
function ComponentEffectLines({ card }: { card: ComponentEffectCard }) {
  return (
    <>
      <p className="text-muted-foreground text-sm">{card.description}</p>
      <p className="text-muted-foreground text-xs leading-5">
        <span className="block" data-slot="effect-reduced-motion">
          {card.reducedMotion}
        </span>
        <span className="block" data-slot="effect-browsers">
          {card.browsers}
        </span>
      </p>
      <CardTags labels={[libraryFamilyLabel({ family: componentEffectsId }) ?? ""]} />
    </>
  );
}

/** A component effect still to come: a still picture marked "Soon", and not a link. */
function SoonCard({ card }: { card: ComponentEffectCard }) {
  const Scene = componentEffectScenes[card.name]?.Scene;
  return (
    <li className="flex">
      <div
        data-testid="component-effect-card"
        data-effect={card.name}
        data-soon=""
        className="flex w-full flex-col overflow-hidden rounded-card border border-border border-dashed bg-surface"
      >
        <div
          aria-hidden="true"
          inert
          data-slot="effect-preview"
          className={`${sceneStyle} aspect-[4/3]`}
        >
          <MotionConfig reducedMotion="always">
            {Scene ? <Scene playing={false} /> : null}
          </MotionConfig>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <span className="flex items-center justify-between gap-2">
            <span className="font-medium text-foreground">{card.title}</span>
            <Badge variant="outline" size="sm" data-slot="soon">
              Soon
            </Badge>
          </span>
          <ComponentEffectLines card={card} />
        </div>
      </div>
    </li>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

const inlineLink = `rounded-badge font-medium text-foreground underline underline-offset-4 ${focusRing}`;

const grid = "grid grid-cols-1 gap-4 sm:grid-cols-2";

export interface EffectsGalleryProps extends Pick<LibraryGallery, "page" | "effects"> {
  elsewhere?: LibraryGallery["elsewhere"];
  presets?: LibraryGallery["presets"];
  /** The "Component effects" section's cards; the section is left out while none is out. */
  componentEffects?: LibraryGallery["componentEffects"];
  /** The "Component moments" section's rows. */
  moments?: LibraryGallery["moments"];
}

/**
 * The Effects, Backgrounds or Interactions page: every one of its items in a small product scene,
 * in the site's theme, narrowed by family, "3D only" and the search box, which are kept in the
 * address. Each scene shows its poster frame until its card is hovered or focused; on a touch
 * screen it plays once as it scrolls into view. With reduced motion every scene holds its poster.
 * At most six play at once. On Interactions the cards are live, component effects (which attach
 * to components and are not placed on a page) have a section of their own, and so do the
 * component moments.
 */
export function EffectsGallery({
  page,
  effects,
  elsewhere = [],
  presets = [],
  componentEffects = [],
  moments = [],
}: EffectsGalleryProps) {
  const { one, many, families } = libraryPages[page];
  const [filter, setFilter] = useState<LibraryFilter>(noFilter);
  // False until the address has been read, so the first render matches the served page.
  const [ready, setReady] = useState(false);
  // The chips fade between states, but not into the ones the address asked for on arrival.
  const [settled, setSettled] = useState(false);
  const { family, depth, query } = filter;

  useEffect(() => {
    setFilter(
      readFilter(
        window.location.search,
        libraryPages[page].families.map(({ id }) => id),
      ),
    );
    setReady(true);
  }, [page]);

  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const { pathname, search, hash } = window.location;
    const next = writeFilter(search, filter);
    if (next !== search) {
      window.history.replaceState(window.history.state, "", `${pathname}${next}${hash}`);
    }
  }, [ready, filter]);

  // The scenes that want to play, in the order they asked.
  const [wanting, setWanting] = useState<string[]>([]);
  const onWants = useCallback((name: string, wants: boolean) => {
    setWanting((current) => {
      const without = current.filter((other) => other !== name);
      if (!wants && without.length === current.length) return current;
      return wants ? [...without, name] : without;
    });
  }, []);
  const playing = new Set(wanting.slice(0, maxPlaying));

  const shownEffects = effects.filter(
    (effect) =>
      (family === "all" || libraryFamilyId(effect) === family) &&
      (!depth || depthTags.some((tag) => effect.tags?.includes(tag))) &&
      matchesQuery(effect, query),
  );
  const liveEffects = componentEffects.filter((card) => !card.soon);
  const shownComponentEffects =
    liveEffects.length > 0 && (family === "all" || family === componentEffectsId) && !depth
      ? componentEffects.filter((card) => matchesQuery(card, query))
      : [];
  const shownMoments =
    family === "all" && !depth
      ? moments.filter((row) =>
          matchesQuery(
            {
              name: row.name,
              title: row.usedBy,
              keywords: row.components.map(({ title }) => title),
            },
            query,
          ),
        )
      : [];

  const total = effects.length + liveEffects.length;
  const count = shownEffects.length + shownComponentEffects.filter((card) => !card.soon).length;
  const filtered = family !== "all" || depth || query.trim() !== "";
  const noun = (number: number) => (number === 1 ? one : many);

  const chips = [
    { id: "all", label: "All" },
    ...families.map(({ id, label }) => ({
      id,
      label,
      // A family with nothing out yet stays in its place, quieter.
      dimmed: !(
        effects.some((effect) => libraryFamilyId(effect) === id) ||
        (id === componentEffectsId && liveEffects.length > 0)
      ),
    })),
  ];
  const foundPresets = query.trim() ? presets.filter((entry) => matchesQuery(entry, query)) : [];
  const also = elsewhereCounts(elsewhere, query);
  const nothing = count === 0 && shownMoments.length === 0;

  return (
    <div
      className="flex flex-col gap-6 not-data-settled:[&_[data-slot=toggle-group-item]]:transition-none"
      data-slot="library-gallery"
      data-ready={ready ? "" : undefined}
      data-settled={settled ? "" : undefined}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-4 min-w-0 overflow-x-auto px-4 py-1 lg:-mx-1 lg:px-1">
            <FilterChips
              label="Family"
              chips={chips}
              value={family}
              onChange={(next) => setFilter((current) => ({ ...current, family: next }))}
              nowrap
            />
          </div>
          <div className="flex items-center gap-4 lg:shrink-0">
            {page === "interactions" ? null : (
              <Switch
                size="sm"
                label="3D only"
                checked={depth}
                onCheckedChange={(next) => setFilter((current) => ({ ...current, depth: next }))}
                className="shrink-0 whitespace-nowrap"
              />
            )}
            <Input
              type="search"
              size="sm"
              aria-label={`Search ${many}`}
              placeholder={`Search ${many}…`}
              start={<SearchIcon />}
              value={query}
              onChange={(event) =>
                setFilter((current) => ({ ...current, query: event.target.value }))
              }
              className="min-w-0 flex-1 lg:w-52 lg:flex-none"
            />
          </div>
        </div>
        <p
          className="font-mono text-muted-foreground text-sm"
          data-testid="effect-count"
          aria-live="polite"
        >
          {filtered ? `${count} of ${total} ${noun(total)}` : `${total} ${noun(total)}`}
        </p>
        {foundPresets.length > 0 ? (
          <p
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
            data-testid="found-presets"
          >
            <span className="text-muted-foreground">Presets</span>
            {foundPresets.map(({ name, href }) => (
              <Link
                key={name}
                href={href}
                prefetch={false}
                className={`inline-flex items-center font-mono ${inlineLink} ${touchTarget}`}
              >
                {name}
              </Link>
            ))}
          </p>
        ) : null}
        {also.length > 0 ? (
          <p className="text-muted-foreground text-sm" data-testid="found-elsewhere">
            Also{" "}
            {also.map((other, index) => (
              <span key={other.page}>
                {index > 0 ? " and " : null}
                {other.count} on{" "}
                <Link
                  href={`${libraryPages[other.page].href}?q=${encodeURIComponent(query.trim())}`}
                  prefetch={false}
                  className={inlineLink}
                >
                  {libraryPages[other.page].title}
                </Link>
              </span>
            ))}
          </p>
        ) : null}
      </div>
      {shownEffects.length > 0 ? (
        <ul className={page === "backgrounds" ? grid : `${grid} lg:grid-cols-3`}>
          {shownEffects.map((effect) =>
            page === "interactions" ? (
              <LiveCard
                key={effect.name}
                name={effect.name}
                title={effect.title}
                href={effectHref(effect)}
                scene={galleryScenes[effect.name]}
                testId="effect-card"
                playing={playing.has(effect.name)}
                onWants={onWants}
              >
                <p className="text-muted-foreground text-sm">{effect.description}</p>
                <CardTags labels={cardLabels(effect)} />
              </LiveCard>
            ) : (
              <EffectCard
                key={effect.name}
                effect={effect}
                wide={page === "backgrounds"}
                playing={playing.has(effect.name)}
                onWants={onWants}
              />
            ),
          )}
        </ul>
      ) : null}
      {nothing ? (
        <div
          className="flex flex-col items-center gap-4 rounded-card border border-border border-dashed px-4 py-16 text-center"
          data-testid="no-matches"
        >
          <p className="max-w-md text-muted-foreground">
            {emptyMessage(filter, many, families.find(({ id }) => id === family)?.label)}
          </p>
          {filtered ? (
            <Button variant="outline" onClick={() => setFilter(noFilter)}>
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : null}
      {shownComponentEffects.length > 0 ? (
        <section
          aria-labelledby={componentEffectsId}
          className={`flex flex-col gap-6 ${shownEffects.length > 0 ? "mt-8" : ""}`}
          data-testid="component-effects"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="flex min-w-0 flex-col gap-2">
              <h2
                id={componentEffectsId}
                className="scroll-mt-22 font-semibold text-2xl text-foreground tracking-tight"
              >
                Component effects
              </h2>
              <p className="max-w-3xl text-muted-foreground leading-relaxed">
                Add-ons for your components. Install one, pass it to{" "}
                <InlineCode>ThemeProvider</InlineCode>, and it attaches to every component of a kind
                through its slot. Your component files don't change.
              </p>
            </div>
            <p
              className="shrink-0 font-mono text-muted-foreground text-sm"
              data-testid="component-effect-count"
            >
              {componentEffectCount(shownComponentEffects)}
            </p>
          </div>
          <ul className={`${grid} lg:grid-cols-3`}>
            {shownComponentEffects.map((card) =>
              card.soon ? (
                <SoonCard key={card.name} card={card} />
              ) : (
                <LiveCard
                  key={card.name}
                  name={card.name}
                  title={card.title}
                  href={libraryItemUrl(card.name, componentEffectsId)}
                  scene={componentEffectScenes[card.name]}
                  testId="component-effect-card"
                  playing={playing.has(card.name)}
                  onWants={onWants}
                >
                  <ComponentEffectLines card={card} />
                </LiveCard>
              ),
            )}
          </ul>
        </section>
      ) : null}
      {shownMoments.length > 0 ? <ComponentMoments rows={shownMoments} /> : null}
    </div>
  );
}

/** The buttons beside the page heading. */
export function EffectsGalleryActions() {
  return (
    <Button variant="outline" render={<Link href={presetGalleryHref} prefetch={false} />}>
      Looking for presets? See all 22 →
    </Button>
  );
}
