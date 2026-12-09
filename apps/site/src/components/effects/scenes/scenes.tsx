"use client";

import { Marquee } from "@internal/ui/components/marquee";
import { NumberTicker } from "@internal/ui/components/number-ticker";
import { PulliField } from "@internal/ui/components/pulli-field";
import { SpotlightCard } from "@internal/ui/components/spotlight-card";
import { TextShimmer } from "@internal/ui/components/text-shimmer";
import { Typewriter } from "@internal/ui/components/typewriter";
import type { CSSProperties, ReactNode } from "react";
import { sampleLogos } from "../../../lib/effect-samples";
import { Bar, Browser, join, Pointer, Terminal, Tick } from "../../scenes/parts";
import { Wordmark } from "../wordmarks";

/**
 * Each effect in a small made-up product scene, about 4:3, using the effect's own component. A
 * scene's poster frame is the effect at its final state, which the effects show while motion is
 * reduced (the gallery holds them there until a card plays). `playing` starts what the scene
 * moves itself, such as the pointer over a pricing card.
 */
export interface SceneProps {
  playing: boolean;
}

/** A landing page whose hero sits on the pulli field, the window running off the foot. */
function PulliScene() {
  return (
    <Browser className="inset-x-5 top-5 -bottom-10">
      <div className="flex h-8 shrink-0 items-center gap-3 border-border border-b px-3.5">
        <Bar w="w-12" tone="strong" />
        <span className="ms-auto flex items-center gap-2.5 @max-2xs:hidden">
          <Bar w="w-7" />
          <Bar w="w-9" />
          <Bar w="w-6" />
        </span>
        <span className="h-4 w-11 rounded-control bg-primary @max-2xs:ms-auto" />
      </div>
      <PulliField
        columns={15}
        rows={9}
        className="flex flex-1 flex-col items-center justify-center gap-2 px-6 pb-10"
      >
        <Bar w="w-36" className="h-2.5 bg-muted-foreground" />
        <Bar w="w-24" className="h-2.5 bg-muted-foreground" />
        <Bar w="w-40" className="mt-1.5" />
        <span className="mt-2.5 flex gap-2">
          <span className="h-5 w-14 rounded-control bg-primary" />
          <span className="h-5 w-12 rounded-control border border-input bg-surface" />
        </span>
      </PulliField>
    </Browser>
  );
}

/** A landing page's "Trusted by" strip of made-up wordmarks, between two sections. */
function MarqueeScene() {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div className="flex flex-col gap-2 px-4 pt-4">
        <Bar w="w-28" tone="strong" />
        <Bar w="w-44" />
        <Bar w="w-36" />
        <span className="mt-1.5 h-5 w-16 rounded-control bg-primary" />
      </div>
      <div className="mt-5 flex flex-col gap-3 border-border border-y bg-background py-4">
        <span className="px-4 text-[0.6875rem] text-muted-foreground leading-none">Trusted by</span>
        {/* Out of the tab order: the whole card is the link. */}
        <Marquee label="Customer logos" tabIndex={-1} gap="sm" fadeEdges className="rounded-none">
          {sampleLogos.map((logo) => (
            <Wordmark key={logo.id} logo={logo} className="text-muted-foreground text-sm" />
          ))}
        </Marquee>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2.5 px-4">
        {[0, 1, 2].map((tile) => (
          <span key={tile} className="flex h-20 flex-col gap-2 rounded-card bg-muted p-2.5">
            <span className="size-3 rounded-full bg-border" />
            <Bar w="w-3/4" className="mt-auto" />
            <Bar w="w-1/2" />
          </span>
        ))}
      </div>
    </Browser>
  );
}

/** Where the pointer rests over the chosen plan, as a share of the card. */
const restingPointer = { "--k-x": "var(--scene-x)", "--k-y": "var(--scene-y)" } as CSSProperties;

/** A pricing page: three plans, the pointer over the middle one and its glow under the pointer. */
function SpotlightScene({ playing }: SceneProps) {
  const plan = (chosen: boolean, index: number) => (
    <SpotlightCard
      key={index}
      // The glow shows as if hovered: the drawn pointer is over this card.
      data-state-hover={chosen ? "" : undefined}
      intensity={0.3}
      className={join(
        "flex w-[34cqw] shrink-0 flex-col gap-2 p-3",
        chosen && playing && "animate-[scene-pointer_3s_var(--ease-in-out)_infinite]",
      )}
      style={chosen ? restingPointer : undefined}
    >
      <Bar w="w-10" tone={chosen ? "strong" : "quiet"} />
      {chosen ? (
        <span className="flex items-baseline gap-0.5 text-foreground">
          <span className="font-semibold text-lg leading-6 tracking-tight">$24</span>
          <span className="text-[0.625rem] text-muted-foreground">/mo</span>
        </span>
      ) : (
        <Bar w="w-12" className="my-2 h-2 bg-border" />
      )}
      <span className="flex flex-col gap-2 border-border border-t pt-2.5">
        {["w-14", "w-11", "w-16", "w-12", "w-10"].map((width) => (
          <span key={width} className="flex items-center gap-1.5">
            <Tick className={chosen ? "text-accent" : "text-faint-foreground"} />
            <Bar w={width} />
          </span>
        ))}
      </span>
      {chosen ? (
        <Pointer className="start-(--scene-x) top-(--scene-y) motion-reduce:animate-none" />
      ) : null}
    </SpotlightCard>
  );
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-12">
      <div className="flex flex-col gap-2 px-3.5 pt-4">
        <Bar w="w-24" tone="strong" />
        <Bar w="w-36" />
      </div>
      {/* The plans run off the foot of the window, so no empty band sits under them. */}
      <div className="mt-4 flex min-h-0 flex-1 gap-[3cqw] px-3.5">
        {[false, true, false].map(plan)}
      </div>
    </Browser>
  );
}

/** A close crop of a landing page's hero, its headline "Ship faster" with a sheen. */
function ShimmerScene() {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div className="flex h-8 shrink-0 items-center gap-3 px-4">
        <Bar w="w-12" tone="strong" />
        <span className="flex items-center gap-2.5">
          <Bar w="w-7" />
          <Bar w="w-9" />
          <Bar w="w-6" />
        </span>
      </div>
      <div className="flex flex-col items-start px-5 pt-5">
        <span className="h-4 w-20 rounded-full bg-muted" />
        <TextShimmer className="mt-3 font-semibold text-[1.75rem] leading-none tracking-tight @xs:text-4xl">
          Ship faster
        </TextShimmer>
        <Bar w="w-48" className="mt-4" />
        <Bar w="w-36" className="mt-2" />
        <span className="mt-4 flex gap-2">
          <span className="h-6 w-16 rounded-control bg-primary" />
          <span className="h-6 w-14 rounded-control border border-input bg-surface" />
        </span>
      </div>
    </Browser>
  );
}

/** Revenue in a dashboard, its total rolling from 1,248 to 1,284. */
function TickerScene() {
  return (
    <Browser className="start-5 top-5 -end-12 -bottom-10">
      <div className="flex flex-1">
        <div className="flex w-14 shrink-0 flex-col gap-3 border-border border-e bg-background px-2.5 pt-3.5 @max-2xs:hidden">
          {["w-6", "w-8", "w-5", "w-7"].map((width, index) => (
            <span key={width} className="flex items-center gap-1.5">
              <span
                className={join(
                  "size-2.5 shrink-0 rounded-xs",
                  index === 0 ? "bg-muted-foreground" : "bg-border",
                )}
              />
              <Bar w={width} tone={index === 0 ? "strong" : "quiet"} className="h-1.5" />
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-3.5">
          <Bar w="w-16" tone="strong" />
          <div className="flex gap-2.5">
            <div className="flex w-40 shrink-0 flex-col rounded-card border border-border bg-surface p-3">
              <span className="text-[0.6875rem] text-muted-foreground leading-none">Revenue</span>
              <span className="mt-2 flex items-baseline gap-2">
                <span className="font-semibold text-2xl text-foreground leading-none tracking-tight">
                  <span>$</span>
                  <NumberTicker value={1284} from={1248} locale="en-US" />
                </span>
                <span className="font-medium text-[0.6875rem] text-success-text leading-none">
                  ↑ 2.9%
                </span>
              </span>
              <span className="mt-3.5 flex h-9 items-end gap-1">
                {[40, 55, 45, 65, 58, 72, 68, 85, 78, 100].map((height, index) => (
                  <span
                    key={height}
                    className={join(
                      "flex-1 rounded-xs",
                      index === 9 ? "bg-chart-1" : "bg-chart-1/35",
                    )}
                    style={{ height: `${height}%` }}
                  />
                ))}
              </span>
            </div>
            <div className="flex w-40 shrink-0 flex-col gap-2 rounded-card border border-border bg-surface p-3">
              <Bar w="w-12" />
              <Bar w="w-16" className="mt-1 h-3 bg-border" />
              <Bar w="w-20" className="mt-auto" />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 rounded-card border border-border p-3">
            <Bar w="w-20" tone="strong" />
            <Bar w="w-32" />
            <Bar w="w-28" />
          </div>
        </div>
      </div>
    </Browser>
  );
}

/** A terminal typing the command that adds an effect. */
function TypewriterScene() {
  return (
    <Terminal className="start-5 top-5 -end-10 -bottom-10">
      {/* Earlier commands and their output, quiet, so the eye lands on the one being typed. */}
      <span className="flex shrink-0 flex-col gap-2 ps-4">
        <Bar w="w-24" className="bg-code-comment/30" />
        <Bar w="w-32" className="bg-code-comment/30" />
        <Bar w="w-16" className="bg-code-comment/30" />
      </span>
      <span className="flex items-center gap-2">
        <span className="text-code-comment">$</span>
        <Bar w="w-16" className="bg-code-comment/50" />
      </span>
      <span className="flex flex-col gap-2 ps-4">
        {["w-28", "w-32"].map((width) => (
          <span key={width} className="flex items-center gap-1.5">
            <Tick className="text-code-success opacity-70" />
            <Bar w={width} className="bg-code-comment/30" />
          </span>
        ))}
      </span>
      <span className="flex items-center gap-2">
        <span className="text-code-comment">$</span>
        <Bar w="w-24" className="bg-code-comment/50" />
      </span>
      <span className="flex flex-col gap-2 ps-4">
        <Bar w="w-36" className="bg-code-comment/30" />
        <Bar w="w-20" className="bg-code-comment/30" />
      </span>
      <span className="flex items-center gap-2">
        <span className="text-code-success">$</span>
        <Typewriter text="npx kolamui add marquee" className="whitespace-pre text-code-text" />
      </span>
    </Terminal>
  );
}

export interface GalleryScene {
  /** The scene, at its poster frame until `playing`. */
  Scene: (props: SceneProps) => ReactNode;
  /**
   * How long the scene plays once on a touch screen, in ms, before it holds its poster again:
   * long enough to end where the poster is, so nothing jumps.
   */
  plays: number;
}

/** Every effect's gallery scene, by registry item name. */
export const galleryScenes: Readonly<Record<string, GalleryScene>> = {
  // A wave crosses the field and every dot is at rest again.
  "pulli-field": { Scene: PulliScene, plays: 3000 },
  // One whole loop of the six wordmarks (--duration-loop each), back where it started.
  marquee: { Scene: MarqueeScene, plays: 9600 },
  // One pass of the pointer, ending where it rests.
  "spotlight-card": { Scene: SpotlightScene, plays: 3000 },
  // Two sweeps of the sheen.
  "text-shimmer": { Scene: ShimmerScene, plays: 3200 },
  // The roll (--duration-tick) and a moment on the new total.
  "number-ticker": { Scene: TickerScene, plays: 1600 },
  // The command, typed one character per --duration-fast.
  typewriter: { Scene: TypewriterScene, plays: 3600 },
};
