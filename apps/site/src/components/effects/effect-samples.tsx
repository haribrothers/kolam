"use client";

import { Marquee } from "@internal/ui/components/marquee";
import { NumberTicker } from "@internal/ui/components/number-ticker";
import { PulliField } from "@internal/ui/components/pulli-field";
import { SpotlightCard } from "@internal/ui/components/spotlight-card";
import { TextShimmer } from "@internal/ui/components/text-shimmer";
import { Typewriter } from "@internal/ui/components/typewriter";
import type { ComponentProps, ReactNode } from "react";
import { sampleImageSize, sampleImages, sampleLogos, spotlightSample } from "@/lib/effect-samples";
import type { ControlValues } from "@/lib/live-playground/controls";
import { Wordmark } from "./wordmarks";

/**
 * Each effect as its playground shows it, with the control values applied. The values were
 * checked against the controls, so each one has the type its prop takes.
 */
type Sample = (values: ControlValues) => ReactNode;

// The values come from controls generated from each effect's props, so these casts only name
// the prop types the registry build already checked.
type Props<T extends (props: never) => unknown> = Parameters<T>[0];
const cast = <T,>(value: unknown) => value as T;

export const effectSamples: Readonly<Record<string, Sample>> = {
  "pulli-field": (values) => (
    <PulliField
      columns={cast<number>(values.columns)}
      rows={cast<number>(values.rows)}
      dotSize={cast<number>(values.dotSize)}
      dotColor={cast<Props<typeof PulliField>["dotColor"]>(values.dotColor)}
      waveSpeed={cast<Props<typeof PulliField>["waveSpeed"]>(values.waveSpeed)}
      crest={cast<Props<typeof PulliField>["crest"]>(values.crest)}
      className="h-64 w-full"
    />
  ),
  marquee: (values) => (
    <Marquee
      label={values.sample === "images" ? "Photos" : "Customer logos"}
      speed={cast<Props<typeof Marquee>["speed"]>(values.speed)}
      reverse={cast<boolean>(values.reverse)}
      gap={cast<Props<typeof Marquee>["gap"]>(values.gap)}
      fadeEdges={cast<boolean>(values.fadeEdges)}
      className="w-full"
    >
      {values.sample === "images"
        ? sampleImages.map((image) => (
            <img
              key={image.src}
              src={image.src}
              alt={image.alt}
              width={sampleImageSize}
              height={sampleImageSize}
              loading="lazy"
              className="h-32 w-40 rounded-card object-cover"
            />
          ))
        : sampleLogos.map((logo) => (
            <Wordmark key={logo.id} logo={logo} className="text-lg text-muted-foreground" />
          ))}
    </Marquee>
  ),
  "spotlight-card": (values) => (
    <SpotlightCard
      glowSize={cast<number>(values.glowSize)}
      intensity={cast<number>(values.intensity)}
      glow={cast<Props<typeof SpotlightCard>["glow"]>(values.glow)}
      className="flex w-64 flex-col gap-1 p-6"
    >
      <span className="font-semibold text-foreground">{spotlightSample.title}</span>
      <span className="text-muted-foreground text-sm">{spotlightSample.body}</span>
    </SpotlightCard>
  ),
  "text-shimmer": (values) => (
    <TextShimmer
      as={cast<ComponentProps<typeof TextShimmer>["as"]>(values.as)}
      speed={cast<Props<typeof TextShimmer>["speed"]>(values.speed)}
      className="m-0 text-center font-semibold text-4xl"
    >
      {String(values.children)}
    </TextShimmer>
  ),
  "number-ticker": (values) => (
    <NumberTicker
      value={cast<number>(values.value)}
      from={cast<number>(values.from)}
      format={cast<Props<typeof NumberTicker>["format"]>(values.format)}
      locale={cast<string>(values.locale)}
      className="font-mono font-semibold text-5xl text-foreground"
    />
  ),
  typewriter: (values) => (
    <Typewriter
      text={String(values.text)}
      speed={cast<Props<typeof Typewriter>["speed"]>(values.speed)}
      caret={cast<boolean>(values.caret)}
      as={cast<Props<typeof Typewriter>["as"]>(values.as)}
      className="m-0 text-center font-mono text-3xl text-foreground"
    />
  ),
};
