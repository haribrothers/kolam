"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Marquee } from "@internal/ui/components/marquee";
import { NumberTicker } from "@internal/ui/components/number-ticker";
import { PulliField } from "@internal/ui/components/pulli-field";
import { SpotlightCard } from "@internal/ui/components/spotlight-card";
import { TextShimmer } from "@internal/ui/components/text-shimmer";
import { Typewriter } from "@internal/ui/components/typewriter";
import { focusRing } from "@internal/ui/system/control";
import { MotionConfig } from "@kolamui/motion";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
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

const logos = ["[LOGO 1]", "[LOGO 2]", "[LOGO 3]", "[LOGO 4]", "[LOGO 5]", "[LOGO 6]"];

/** Each effect as its card shows it, in the theme's colours. */
const previews: Record<string, () => ReactNode> = {
  "pulli-field": () => <PulliField columns={13} rows={6} className="size-full" />,
  marquee: () => (
    // Out of the tab order: the whole card is the link.
    <Marquee label="Logos" tabIndex={-1} className="w-full">
      {logos.map((logo) => (
        <span
          key={logo}
          className="rounded-control border border-border bg-surface px-3 py-1.5 font-mono text-muted-foreground text-xs"
        >
          {logo}
        </span>
      ))}
    </Marquee>
  ),
  "spotlight-card": () => (
    <SpotlightCard className="flex w-52 flex-col gap-1 p-4">
      <span className="font-semibold text-foreground text-sm">Launch week</span>
      <span className="text-muted-foreground text-xs">Follows your theme.</span>
    </SpotlightCard>
  ),
  "text-shimmer": () => <TextShimmer className="font-semibold text-3xl">Ship faster</TextShimmer>,
  "number-ticker": () => (
    <span className="flex items-center gap-3">
      <NumberTicker
        value={1284}
        from={1272}
        locale="en-US"
        className="font-mono font-semibold text-4xl text-foreground"
      />
      <Badge variant="outline" size="sm">
        ↑ 12
      </Badge>
    </span>
  ),
  typewriter: () => <Typewriter text="npx" className="font-mono text-3xl text-foreground" />,
};

/**
 * Reports whether at least half of the element shows, so a preview starts only then: on a phone
 * the cards are one column, and a sliver of one shouldn't set it going.
 */
function useHalfShown(element: { current: Element | null }, onChange: (shown: boolean) => void) {
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        onChange(Boolean(entry?.isIntersecting && entry.intersectionRatio >= startAt - 0.01)),
      { threshold: [0, startAt] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [element, onChange]);
}

function EffectCard({
  effect,
  playing,
  onShown,
}: {
  effect: GalleryEffect;
  playing: boolean;
  onShown: (name: string, shown: boolean) => void;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const report = useCallback((shown: boolean) => onShown(effect.name, shown), [effect, onShown]);
  useHalfShown(preview, report);
  const Preview = previews[effect.name];
  return (
    <li className="flex">
      <Link
        href={effectHref(effect.name)}
        prefetch={false}
        data-testid="effect-card"
        data-effect={effect.name}
        data-playing={playing ? "" : undefined}
        className={`flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input ${focusRing}`}
      >
        <div
          ref={preview}
          aria-hidden="true"
          data-slot="effect-preview"
          className="flex h-44 items-center justify-center overflow-hidden border-border border-b bg-background-sunken p-4"
        >
          {/* Until it may play, a preview holds its still frame; it starts afresh each time. */}
          <MotionConfig reducedMotion={playing ? "user" : "always"}>
            {Preview ? <Preview key={playing ? "playing" : "still"} /> : null}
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
 * The Effects page: every effect running in the site's theme. A preview starts once half of it
 * shows and holds still otherwise; at most six play at once.
 */
export function EffectsGallery() {
  // The effects whose previews show, in the order they came into view.
  const [shown, setShown] = useState<string[]>([]);
  const onShown = useCallback((name: string, isShown: boolean) => {
    setShown((current) => {
      const without = current.filter((other) => other !== name);
      return isShown ? [...without, name] : without;
    });
  }, []);
  const playing = new Set(shown.slice(0, maxPlaying));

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
            onShown={onShown}
          />
        ))}
      </ul>
    </div>
  );
}
