"use client";

import { AthangudiTiles } from "@internal/ui/components/athangudi-tiles";
import { Badge } from "@internal/ui/components/badge";
import { BeamLines } from "@internal/ui/components/beam-lines";
import { BlockPrint } from "@internal/ui/components/block-print";
import { Button } from "@internal/ui/components/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@internal/ui/components/card";
import { ColourWash } from "@internal/ui/components/colour-wash";
import { ContourLines } from "@internal/ui/components/contour-lines";
import { DawnGlow } from "@internal/ui/components/dawn-glow";
import { DawnRays } from "@internal/ui/components/dawn-rays";
import { DaySky } from "@internal/ui/components/day-sky";
import { DiyaLights } from "@internal/ui/components/diya-lights";
import { EmberField } from "@internal/ui/components/ember-field";
import { EmptyState } from "@internal/ui/components/empty-state";
import { FabricFlow } from "@internal/ui/components/fabric-flow";
import { Fluid, type FluidHandle } from "@internal/ui/components/fluid";
import { GlowCard } from "@internal/ui/components/glow-card";
import { GlowOrb } from "@internal/ui/components/glow-orb";
import { GlyphField } from "@internal/ui/components/glyph-field";
import { Grain } from "@internal/ui/components/grain";
import { IkatBands } from "@internal/ui/components/ikat-bands";
import { ImageMorph } from "@internal/ui/components/image-morph";
import { ImageRipple } from "@internal/ui/components/image-ripple";
import { InteractiveGrid } from "@internal/ui/components/interactive-grid";
import { IsometricCubes } from "@internal/ui/components/isometric-cubes";
import { JaliLight } from "@internal/ui/components/jali-light";
import { KolamBorder } from "@internal/ui/components/kolam-border";
import { KolamCheck } from "@internal/ui/components/kolam-check";
import { KolamFlow } from "@internal/ui/components/kolam-flow";
import { KolamPattern } from "@internal/ui/components/kolam-pattern";
import { KolamSpinner } from "@internal/ui/components/kolam-spinner";
import { KolamTiles } from "@internal/ui/components/kolam-tiles";
import { LampRings } from "@internal/ui/components/lamp-rings";
import { LightCorridor } from "@internal/ui/components/light-corridor";
import { LightPour } from "@internal/ui/components/light-pour";
import { LoomWeave } from "@internal/ui/components/loom-weave";
import { Marquee } from "@internal/ui/components/marquee";
import { MonsoonBolt, type MonsoonBoltHandle } from "@internal/ui/components/monsoon-bolt";
import { NumberRoll } from "@internal/ui/components/number-roll";
import { Pattern } from "@internal/ui/components/pattern";
import { PerspectiveGrid } from "@internal/ui/components/perspective-grid";
import { PetalDrift } from "@internal/ui/components/petal-drift";
import { PosterTwist } from "@internal/ui/components/poster-twist";
import { PowderDrift } from "@internal/ui/components/powder-drift";
import { PulliField } from "@internal/ui/components/pulli-field";
import { PulliNetwork } from "@internal/ui/components/pulli-network";
import { PulliRelief } from "@internal/ui/components/pulli-relief";
import { RainRipples } from "@internal/ui/components/rain-ripples";
import { RangoliMandala } from "@internal/ui/components/rangoli-mandala";
import { ReliefTiles } from "@internal/ui/components/relief-tiles";
import { RippleLines } from "@internal/ui/components/ripple-lines";
import { ScanSweep } from "@internal/ui/components/scan-sweep";
import { SikkuWeave } from "@internal/ui/components/sikku-weave";
import { Spectrum } from "@internal/ui/components/spectrum";
import { StarKolam } from "@internal/ui/components/star-kolam";
import { StarStreaks } from "@internal/ui/components/star-streaks";
import { TextShimmer } from "@internal/ui/components/text-shimmer";
import { Typewriter } from "@internal/ui/components/typewriter";
import { ZariBands } from "@internal/ui/components/zari-bands";
import { type ComponentProps, type ComponentType, type ReactNode, useRef } from "react";
import {
  glowSample,
  heroSample,
  morphSlides,
  posterSamples,
  pourSample,
  sampleImageSize,
  sampleImages,
  sampleLogos,
  stageContent,
} from "@/lib/effect-samples";
import type { ControlValues } from "@/lib/live-playground/controls";
import { cardSamples } from "./card-samples";
import { depthSamples } from "./depth-samples";
import { feedbackSamples } from "./feedback-samples";
import { gallerySamples } from "./gallery-samples";
import { interactionSamples } from "./interaction-samples";
import { navSamples } from "./nav-samples";
import { textSamples } from "./text-samples";
import { Wordmark, WordmarkGlyph } from "./wordmarks";

/**
 * Each effect as its playground shows it, with the control values applied. The values were
 * checked against the controls, so each one has the type its prop takes.
 */
type Sample = (values: ControlValues) => ReactNode;

// The values come from controls generated from each effect's props, so these casts only name
// the prop types the registry build already checked.
type Props<T extends (props: never) => unknown> = Parameters<T>[0];
const cast = <T,>(value: unknown) => value as T;

/** A background with every setting, behind a hero whose words are marked `data-quiet`. */
const behindHero =
  (Background: ComponentType<never>, ground = "", place = "items-center"): Sample =>
  (values) => {
    const Box = Background as ComponentType<{ className: string; children: ReactNode }>;
    return (
      <Box
        {...values}
        className={`flex h-full min-h-full w-full ${place} justify-center p-6 ${ground}`}
      >
        <div data-quiet="" className="flex max-w-sm flex-col gap-2 text-center">
          <span className="font-semibold text-3xl text-foreground">{heroSample.title}</span>
          <span className="text-muted-foreground">{heroSample.body}</span>
        </div>
      </Box>
    );
  };

/** A background that plays once on a page, made to play each time the stage starts it. */
const playsAgain = (Background: ComponentType<never>): Sample => {
  const Once = behindHero(Background);
  return (values) => Once({ ...values, once: false });
};

/**
 * The liquid behind a hero, with a button that splashes it as the pointer can. With the Page area
 * it is fixed to the window; the stage's own transform keeps it inside the stage.
 */
function StirredFluid({ values }: { values: ControlValues }) {
  const fluid = useRef<FluidHandle>(null);
  return (
    <div className="isolate flex h-full min-h-full w-full transform-gpu">
      <Fluid
        {...values}
        ref={fluid}
        className="flex min-h-full w-full flex-1 items-center justify-center p-6"
      >
        <div data-quiet="" className="flex max-w-sm flex-col items-center gap-2 text-center">
          <span className="font-semibold text-3xl text-foreground">{heroSample.title}</span>
          <span className="text-muted-foreground">{heroSample.body}</span>
          <Button variant="outline" size="sm" onClick={() => fluid.current?.splash()}>
            Stir
          </Button>
        </div>
      </Fluid>
    </div>
  );
}

/** A product card the light falls on, made of the kit's own card, badge and button. */
function LitCard({ values }: { values: ControlValues }) {
  return (
    <LightPour
      {...values}
      className="flex h-full min-h-full w-full items-end justify-center px-6 pt-40 pb-10"
    >
      <div data-quiet="" className="absolute top-5 left-5 flex max-w-44 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">{pourSample.kicker}</span>
        <span className="font-semibold text-base text-foreground">{pourSample.heading}</span>
      </div>
      <Card data-light-target="" className="w-full max-w-sm">
        <CardHeader>
          <Badge variant="accent" className="w-fit">
            {pourSample.badge}
          </Badge>
          <CardTitle>{pourSample.title}</CardTitle>
          <CardDescription>{pourSample.body}</CardDescription>
        </CardHeader>
        <CardFooter className="justify-between">
          <span className="font-semibold text-foreground text-lg">{pourSample.price}</span>
          <Button size="sm">{pourSample.action}</Button>
        </CardFooter>
      </Card>
    </LightPour>
  );
}

/** The bolt behind a hero, with a button that brings another one down. */
function StruckBolt({ values }: { values: ControlValues }) {
  const bolt = useRef<MonsoonBoltHandle>(null);
  return (
    <MonsoonBolt
      {...values}
      ref={bolt}
      className="flex h-full min-h-full w-full items-center justify-center p-6"
    >
      <div data-quiet="" className="flex max-w-sm flex-col items-center gap-2 text-center">
        <span className="font-semibold text-3xl text-foreground">{heroSample.title}</span>
        <span className="text-muted-foreground">{heroSample.body}</span>
        <Button variant="outline" size="sm" onClick={() => bolt.current?.strike()}>
          Strike
        </Button>
      </div>
    </MonsoonBolt>
  );
}

/** A photo that ripples, or the words the Text control holds. */
function RippledImage({ values }: { values: ControlValues }) {
  return (
    <ImageRipple
      {...values}
      src="/samples/images/shore.webp"
      alt="Waves on a black sand beach"
      className={
        values.target === "text" ? "h-64 w-full" : "aspect-3/2 w-full max-w-2xl rounded-card"
      }
    />
  );
}

/** Four photos that melt into each other; with bend, each slide has its title and ground. */
function MorphedImages({ values }: { values: ControlValues }) {
  return (
    <ImageMorph
      {...values}
      images={morphSlides}
      label="Photos"
      className="aspect-3/2 w-full max-w-2xl rounded-card"
    />
  );
}

/** Six photos in a column that twists as it moves. */
function TwistedPosters({ values }: { values: ControlValues }) {
  return (
    <PosterTwist
      {...values}
      items={posterSamples}
      label="Posters"
      className="h-[32rem] w-full max-w-3xl"
    />
  );
}

/** Two made-up companies joined to a product in the middle of the stage. */
function Joined({ values }: { values: ControlValues }) {
  const ends = [useRef(null), useRef(null), useRef(null), useRef(null)] as const;
  const hub = useRef(null);
  const tile =
    "grid size-14 place-items-center rounded-card border border-border bg-surface text-foreground text-xl shadow-raised";
  const side = (first: 0 | 2) => (
    <div className="flex flex-col gap-14">
      {([first, first + 1] as (0 | 1 | 2 | 3)[]).map((index) => (
        <span key={index} ref={ends[index]} className={tile}>
          <WordmarkGlyph id={(sampleLogos[index] as (typeof sampleLogos)[number]).id} />
        </span>
      ))}
    </div>
  );
  return (
    <BeamLines
      {...values}
      pairs={ends.map((end) => [end, hub] as const)}
      className="flex h-full min-h-full w-full flex-col items-center justify-center gap-12 p-6"
    >
      <div data-quiet="" className="flex flex-col items-center gap-2 text-center">
        <p className="font-semibold text-2xl text-foreground">Everything joins up</p>
        <p className="text-muted-foreground text-sm">Your app, at the middle of your tools.</p>
      </div>
      <div className="flex w-full max-w-lg items-center justify-between">
        {side(0)}
        <span
          ref={hub}
          className="rounded-card border border-border bg-surface px-5 py-4 font-semibold text-foreground shadow-raised"
        >
          Your app
        </span>
        {side(2)}
      </div>
    </BeamLines>
  );
}

/** The marquee's logos or photos. Bent ends run to the sides of the stage, with room to bend. */
function MarqueeSample({ values }: { values: ControlValues }) {
  const strip = (
    <Marquee
      label={stageContent("marquee", values).content === "images" ? "Photos" : "Customer logos"}
      speed={cast<Props<typeof Marquee>["speed"]>(values.speed)}
      reverse={cast<boolean>(values.reverse)}
      gap={cast<Props<typeof Marquee>["gap"]>(values.gap)}
      edges={cast<Props<typeof Marquee>["edges"]>(values.edges)}
      bend={cast<number>(values.bend)}
      bendShape={cast<Props<typeof Marquee>["bendShape"]>(values.bendShape)}
      bendReach={cast<number>(values.bendReach)}
      fringe={cast<number>(values.fringe)}
      scrollBoost={cast<boolean>(values.scrollBoost)}
      drag={cast<boolean>(values.drag)}
      className="w-full"
    >
      {stageContent("marquee", values).content === "images"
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
  );
  if (values.edges !== "bend") return strip;
  return <div className="flex h-full min-h-full w-full items-center py-16">{strip}</div>;
}

export const effectSamples: Readonly<Record<string, Sample>> = {
  ...cardSamples,
  ...depthSamples,
  ...feedbackSamples,
  ...gallerySamples,
  ...interactionSamples,
  ...navSamples,
  ...textSamples,
  "beam-lines": (values) => <Joined values={values} />,
  "colour-wash": behindHero(ColourWash),
  "dawn-glow": behindHero(DawnGlow),
  "dawn-rays": behindHero(DawnRays),
  // Grain shows on a smooth colour, so its stage has a gradient to sit on.
  grain: behindHero(Grain, "bg-linear-to-br from-background to-accent-subtle"),
  pattern: behindHero(Pattern),
  "powder-drift": behindHero(PowderDrift),
  "pulli-field": behindHero(PulliField),
  "star-streaks": behindHero(StarStreaks),
  "isometric-cubes": behindHero(IsometricCubes),
  "perspective-grid": behindHero(PerspectiveGrid),
  "ripple-lines": behindHero(RippleLines),
  "interactive-grid": behindHero(InteractiveGrid),
  "glyph-field": behindHero(GlyphField),
  "contour-lines": behindHero(ContourLines),
  "athangudi-tiles": playsAgain(AthangudiTiles),
  "jali-light": behindHero(JaliLight),
  "ikat-bands": behindHero(IkatBands),
  "block-print": playsAgain(BlockPrint),
  "loom-weave": behindHero(LoomWeave),
  "day-sky": behindHero(DaySky),
  "rain-ripples": behindHero(RainRipples),
  "diya-lights": behindHero(DiyaLights),
  "petal-drift": behindHero(PetalDrift),
  "pulli-network": behindHero(PulliNetwork),
  "star-kolam": behindHero(StarKolam),
  "kolam-border": behindHero(KolamBorder),
  "rangoli-mandala": behindHero(RangoliMandala),
  spectrum: behindHero(Spectrum),
  "scan-sweep": behindHero(ScanSweep),
  // The words sit under the orb, so that its middle shows.
  // With no level of its own the orb keeps a rhythm, so a level of 0 is none.
  "glow-orb": ({ level, ...values }) =>
    behindHero(GlowOrb, "", "items-end")({ ...values, ...(level ? { level } : {}) }),
  "light-corridor": behindHero(LightCorridor),
  "lamp-rings": behindHero(LampRings),
  "light-pour": (values) => <LitCard values={values} />,
  "monsoon-bolt": (values) => <StruckBolt values={values} />,
  "image-morph": (values) => <MorphedImages values={values} />,
  "image-ripple": (values) => <RippledImage values={values} />,
  "poster-twist": (values) => <TwistedPosters values={values} />,
  "ember-field": behindHero(EmberField),
  "kolam-flow": behindHero(KolamFlow),
  "fabric-flow": behindHero(FabricFlow),
  "zari-bands": behindHero(ZariBands),
  "pulli-relief": behindHero(PulliRelief),
  "relief-tiles": behindHero(ReliefTiles),
  fluid: (values) => <StirredFluid values={values} />,
  "kolam-tiles": behindHero(KolamTiles),
  "sikku-weave": behindHero(SikkuWeave),
  marquee: (values) => <MarqueeSample values={values} />,
  "glow-card": (values) => (
    <GlowCard
      {...values}
      // The dots need room to open over.
      className={
        values.light === "pulli"
          ? "flex h-72 w-full max-w-lg flex-col justify-end gap-1 p-6"
          : "flex w-64 flex-col gap-1 p-6"
      }
    >
      <span className="font-semibold text-foreground">{glowSample.title}</span>
      <span className="text-muted-foreground text-sm">{glowSample.body}</span>
    </GlowCard>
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
  "number-roll": (values) => (
    <NumberRoll
      value={cast<number>(values.value)}
      from={cast<number>(values.from)}
      format={cast<Props<typeof NumberRoll>["format"]>(values.format)}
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
  "kolam-spinner": (values) => (
    <div className="flex w-72 items-center gap-3 rounded-card border border-border bg-surface p-4">
      <KolamSpinner
        size={cast<Props<typeof KolamSpinner>["size"]>(values.size)}
        label={String(values.label)}
        color={cast<Props<typeof KolamSpinner>["color"]>(values.color)}
      />
      {/* The spinner says its label; the words beside it are for sighted readers. */}
      <span className="font-medium text-foreground text-sm" aria-hidden="true">
        Publishing theme…
      </span>
    </div>
  ),
  "kolam-check": (values) => (
    <div className="flex w-72 flex-col items-center gap-3 rounded-card border border-border bg-surface p-6">
      <KolamCheck
        // Drawn afresh when its size or label changes, so the change shows.
        key={`${values.size} ${values.label}`}
        size={cast<Props<typeof KolamCheck>["size"]>(values.size)}
        label={String(values.label)}
      />
      <p className="m-0 font-medium text-foreground text-sm" aria-hidden="true">
        Theme published
      </p>
    </div>
  ),
  "kolam-pattern": (values) => (
    <EmptyState
      className="w-80 rounded-card border border-border bg-surface"
      art={
        <KolamPattern
          name={cast<Props<typeof KolamPattern>["name"]>(values.name)}
          animate={cast<boolean>(values.animate)}
          unfinished={cast<boolean>(values.unfinished)}
          lineColor={cast<Props<typeof KolamPattern>["lineColor"]>(values.lineColor)}
        />
      }
      title="No projects yet"
      description="Start one and it will show here."
      action={<Button>New project</Button>}
    />
  ),
};
