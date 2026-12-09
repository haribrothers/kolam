"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import { MotionConfig, useReducedMotion } from "@kolamui/motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeading } from "@/components/site-pages/page-heading";
import {
  effectFamilyTitles,
  effectHref,
  type GalleryEffect,
  galleryEffects,
  maxPlaying,
  startAt,
} from "@/lib/effects-gallery";
import { presetGalleryHref } from "@/lib/motion-docs";
import { galleryScenes } from "./scenes/scenes";

/** True on screens that can't hover, such as phones: their scenes play as they scroll in. */
function useNoHover(): boolean {
  const [noHover, setNoHover] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(hover: none)");
    const update = () => setNoHover(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return noHover;
}

/**
 * How much of the scene shows: any of it, and at least half. A scene only plays while it shows,
 * and on a touch screen it starts once half of it does, so a sliver of one doesn't set it going.
 */
function useShown(element: { current: Element | null }) {
  const [shown, setShown] = useState({ any: false, half: false });
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setShown({
          any: Boolean(entry?.isIntersecting),
          half: Boolean(entry?.isIntersecting && entry.intersectionRatio >= startAt - 0.01),
        }),
      { threshold: [0, startAt] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [element]);
  return shown;
}

function EffectCard({
  effect,
  playing,
  onWants,
}: {
  effect: GalleryEffect;
  playing: boolean;
  /** Asks to play the scene, or says it no longer wants to. */
  onWants: (name: string, wants: boolean) => void;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const shown = useShown(preview);
  const reduced = useReducedMotion();
  const noHover = useNoHover();
  const [pointer, setPointer] = useState(false);
  const [focused, setFocused] = useState(false);
  // On a touch screen: playing its one pass after half of it scrolled into view.
  const [passing, setPassing] = useState(false);
  const scene = galleryScenes[effect.name];
  const plays = scene?.plays ?? 0;

  useEffect(() => {
    if (!noHover || !shown.half) return;
    setPassing(true);
    const timer = setTimeout(() => setPassing(false), plays);
    return () => {
      clearTimeout(timer);
      setPassing(false);
    };
  }, [noHover, shown.half, plays]);

  const wants = !reduced && shown.any && (pointer || focused || passing);
  useEffect(() => onWants(effect.name, wants), [effect.name, wants, onWants]);

  const Scene = scene?.Scene;
  return (
    <li className="flex">
      <Link
        href={effectHref(effect.name)}
        prefetch={false}
        data-testid="effect-card"
        data-effect={effect.name}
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
          data-slot="effect-preview"
          data-scene={Scene ? effect.name : undefined}
          className="@container pointer-events-none relative aspect-[4/3] overflow-hidden border-border border-b bg-background-sunken"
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
              {effectFamilyTitles[effect.family]}
            </Badge>
          </p>
        </div>
      </Link>
    </li>
  );
}

/**
 * The Effects page: every effect in a small product scene, in the site's theme. Each scene shows
 * its poster frame until its card is hovered or focused; on a touch screen it plays once as it
 * scrolls into view. With reduced motion every scene holds its poster. At most six play at once.
 */
export function EffectsGallery() {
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
      <PageHeading
        title="Effects"
        lead="Text, background, card and carousel effects for landing pages. Each one follows your theme colours and has a still form for reduced motion."
        actions={
          <Button variant="outline" render={<Link href={presetGalleryHref} prefetch={false} />}>
            Looking for presets? See all 22 →
          </Button>
        }
      />
      <p className="font-mono text-muted-foreground text-sm" data-testid="effect-count">
        {galleryEffects.length} effects
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {galleryEffects.map((effect) => (
          <EffectCard
            key={effect.name}
            effect={effect}
            playing={playing.has(effect.name)}
            onWants={onWants}
          />
        ))}
      </ul>
    </div>
  );
}
