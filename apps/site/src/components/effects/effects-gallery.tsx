"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import { MotionConfig, useReducedMotion } from "@kolamui/motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNoHover, useShown } from "@/components/scenes/visibility";
import { InlineCode } from "@/components/site-pages/page-heading";
import {
  type ComponentEffectCard,
  componentEffectCount,
  componentEffectsId,
} from "@/lib/component-effects";
import {
  effectHref,
  type GalleryEffect,
  galleryEffectsOn,
  maxPlaying,
  startAt,
} from "@/lib/effects-gallery";
import { presetGalleryHref } from "@/lib/motion-docs";
import {
  type LibraryPageId,
  libraryFamilyLabel,
  libraryItemUrl,
  libraryPages,
} from "@/lib/motion-library";
import { componentEffectScenes } from "./scenes/component-effect-scenes";
import { type GalleryScene, galleryScenes } from "./scenes/scenes";

/** Asks to play a card's scene, or says it no longer wants to. */
type OnWants = (name: string, wants: boolean) => void;

/**
 * When a card's scene wants to play: while the card is hovered or focused, or for one pass on a
 * touch screen once half of it shows. Never off screen, and never with reduced motion.
 */
function useCardPlay(name: string, scene: GalleryScene | undefined, onWants: OnWants) {
  const preview = useRef<HTMLDivElement>(null);
  const shown = useShown(preview, startAt);
  const reduced = useReducedMotion();
  const noHover = useNoHover();
  const [pointer, setPointer] = useState(false);
  const [focused, setFocused] = useState(false);
  // On a touch screen: playing its one pass after half of it scrolled into view.
  const [passing, setPassing] = useState(false);
  const plays = scene?.plays ?? 0;

  useEffect(() => {
    if (!noHover || !shown.half || plays === 0) return;
    setPassing(true);
    const timer = setTimeout(() => setPassing(false), plays);
    return () => {
      clearTimeout(timer);
      setPassing(false);
    };
  }, [noHover, shown.half, plays]);

  const wants = !reduced && shown.any && (pointer || focused || passing);
  useEffect(() => onWants(name, wants), [name, wants, onWants]);

  return {
    preview,
    /** The card's own handlers: it plays while the pointer is over it or it has focus. */
    handlers: {
      onPointerEnter: (event: { pointerType: string }) => setPointer(event.pointerType !== "touch"),
      onPointerLeave: () => setPointer(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  };
}

const cardStyle = `flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input ${focusRing}`;

function EffectCard({
  effect,
  playing,
  onWants,
}: {
  effect: GalleryEffect;
  playing: boolean;
  onWants: OnWants;
}) {
  const scene = galleryScenes[effect.name];
  const { preview, handlers } = useCardPlay(effect.name, scene, onWants);

  const Scene = scene?.Scene;
  return (
    <li className="flex">
      <Link
        href={effectHref(effect)}
        prefetch={false}
        data-testid="effect-card"
        data-effect={effect.name}
        data-playing={playing ? "" : undefined}
        {...handlers}
        className={cardStyle}
      >
        <div
          ref={preview}
          aria-hidden="true"
          inert
          data-slot="effect-preview"
          data-scene={Scene ? effect.name : undefined}
          className={sceneStyle}
        >
          {/*
           * At rest a scene holds its poster frame: the effect's still form, its final state.
           * Hovered or focused it plays from the start, and leaving brings the poster back.
           */}
          <MotionConfig reducedMotion={playing ? "user" : "always"}>
            {Scene ? <Scene key={playing ? "playing" : "poster"} playing={playing} /> : null}
          </MotionConfig>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <span className="font-medium text-foreground">{effect.title}</span>
          <p className="text-muted-foreground text-sm">{effect.description}</p>
          <p className="mt-auto pt-1" data-slot="effect-family">
            <Badge variant="outline" size="sm">
              {libraryFamilyLabel(effect)}
            </Badge>
          </p>
        </div>
      </Link>
    </li>
  );
}

const sceneStyle =
  "@container pointer-events-none relative aspect-[4/3] overflow-hidden border-border border-b bg-background-sunken";

/** The words of a component effect's card: its name, what it does, and what it needs. */
function ComponentEffectText({ card }: { card: ComponentEffectCard }) {
  return (
    <div className="flex flex-1 flex-col gap-1.5 p-4">
      <span className="flex items-center justify-between gap-2">
        <span className="font-medium text-foreground">{card.title}</span>
        {card.soon ? (
          <Badge variant="outline" size="sm" data-slot="soon">
            Soon
          </Badge>
        ) : null}
      </span>
      <p className="text-muted-foreground text-sm">{card.description}</p>
      <p className="mt-auto pt-1 text-muted-foreground text-xs leading-5">
        <span className="block" data-slot="effect-reduced-motion">
          {card.reducedMotion}
        </span>
        <span className="block" data-slot="effect-browsers">
          {card.browsers}
        </span>
      </p>
    </div>
  );
}

/**
 * A component effect's card. One that is out links to its page and plays its scene like every
 * other card; one still to come is a still picture marked "Soon", and not a link.
 */
function ComponentEffectGalleryCard({
  card,
  playing,
  onWants,
}: {
  card: ComponentEffectCard;
  playing: boolean;
  onWants: OnWants;
}) {
  const scene = componentEffectScenes[card.name];
  const { preview, handlers } = useCardPlay(card.name, card.soon ? undefined : scene, onWants);
  const Scene = scene?.Scene;
  const picture = (
    <div
      ref={preview}
      aria-hidden="true"
      inert
      data-slot="effect-preview"
      data-scene={Scene ? card.name : undefined}
      className={sceneStyle}
    >
      <MotionConfig reducedMotion={playing ? "user" : "always"}>
        {Scene ? <Scene key={playing ? "playing" : "poster"} playing={playing} /> : null}
      </MotionConfig>
    </div>
  );
  if (card.soon) {
    return (
      <li className="flex">
        <div
          data-testid="component-effect-card"
          data-effect={card.name}
          data-soon=""
          className="flex w-full flex-col overflow-hidden rounded-card border border-border border-dashed bg-surface"
        >
          {picture}
          <ComponentEffectText card={card} />
        </div>
      </li>
    );
  }
  return (
    <li className="flex">
      <Link
        href={libraryItemUrl(card.name, componentEffectsId)}
        prefetch={false}
        data-testid="component-effect-card"
        data-effect={card.name}
        data-playing={playing ? "" : undefined}
        {...handlers}
        className={cardStyle}
      >
        {picture}
        <ComponentEffectText card={card} />
      </Link>
    </li>
  );
}

export interface EffectsGalleryProps {
  /** Whose items it shows. */
  page: LibraryPageId;
  /** The "Component effects" section's cards; the section is left out while none is out. */
  componentEffects?: readonly ComponentEffectCard[];
}

/**
 * The Effects, Backgrounds or Interactions page: every one of its items in a small product scene, in the site's theme. Each scene shows
 * its poster frame until its card is hovered or focused; on a touch screen it plays once as it
 * scrolls into view. With reduced motion every scene holds its poster. At most six play at once.
 * Component effects, which attach to components and are not placed on a page, have a section of
 * their own under the rest.
 */
export function EffectsGallery({ page, componentEffects = [] }: EffectsGalleryProps) {
  const effects = galleryEffectsOn(page);
  const { one, many } = libraryPages[page];
  const count = effects.length + componentEffects.filter((card) => !card.soon).length;
  // The scenes that want to play, in the order they asked.
  const [wanting, setWanting] = useState<string[]>([]);
  const onWants = useCallback((name: string, wants: boolean) => {
    setWanting((current) => {
      const without = current.filter((other) => other !== name);
      return wants ? [...without, name] : without;
    });
  }, []);
  const playing = new Set(wanting.slice(0, maxPlaying));

  return (
    <div className="flex flex-col gap-8">
      <p className="font-mono text-muted-foreground text-sm" data-testid="effect-count">
        {count} {count === 1 ? one : many}
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {effects.map((effect) => (
          <EffectCard
            key={effect.name}
            effect={effect}
            playing={playing.has(effect.name)}
            onWants={onWants}
          />
        ))}
      </ul>
      {componentEffects.some((card) => !card.soon) ? (
        <section
          aria-labelledby={componentEffectsId}
          className="mt-8 flex flex-col gap-6"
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
              {componentEffectCount(componentEffects)}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {componentEffects.map((card) => (
              <ComponentEffectGalleryCard
                key={card.name}
                card={card}
                playing={playing.has(card.name)}
                onWants={onWants}
              />
            ))}
          </ul>
        </section>
      ) : null}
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
