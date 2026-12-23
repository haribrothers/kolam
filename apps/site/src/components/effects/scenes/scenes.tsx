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
import { FabricFlow } from "@internal/ui/components/fabric-flow";
import { Fluid } from "@internal/ui/components/fluid";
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
import { MonsoonBolt } from "@internal/ui/components/monsoon-bolt";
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
import { MotionConfig } from "@kolamui/motion";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import {
  heroSample,
  morphSlides,
  posterSamples,
  pourSample,
  sampleLogos,
} from "../../../lib/effect-samples";
import { Bar, Browser, join, Pointer, Terminal, Tick } from "../../scenes/parts";
import { Wordmark, WordmarkGlyph } from "../wordmarks";
import { cardScenes } from "./card-scenes";
import { depthScenes } from "./depth-scenes";
import { feedbackScenes } from "./feedback-scenes";
import { galleryItemScenes } from "./gallery-scenes";
import { interactionScenes } from "./interaction-scenes";
import { navScenes } from "./nav-scenes";
import { textScenes } from "./text-scenes";

/**
 * Each effect in a small made-up product scene, about 4:3, using the effect's own component. A
 * scene's poster frame is the effect at its final state, which the effects show while motion is
 * reduced (the gallery holds them there until a card plays). `playing` starts what the scene
 * moves itself, such as the pointer over a pricing card.
 */
export interface SceneProps {
  playing: boolean;
  /**
   * On a touch screen: the card is in view, so what it attaches to its own buttons should already
   * be there for the first tap.
   */
  ready?: boolean;
}

/**
 * What a background's card puts on top of it: a page's bar, then a headline and its lead marked
 * `data-quiet`, so the card shows how readable the text stays over that background.
 */
function HeroOverBackground({ title, body }: { title: string; body: string }) {
  return (
    <>
      <span className="absolute inset-x-0 top-0 flex h-9 items-center gap-2.5 border-border border-b bg-surface px-4">
        <Bar w="w-12" tone="strong" />
        <span className="ms-auto flex items-center gap-2.5">
          <Bar w="w-7" />
          <Bar w="w-9" />
        </span>
        <span className="h-4 w-11 rounded-control bg-primary" />
      </span>
      <span data-quiet="" className="flex max-w-full flex-col items-center gap-1.5 text-center">
        <span className="font-semibold text-2xl text-foreground tracking-tight @md:text-4xl">
          {title}
        </span>
        <span className="text-muted-foreground text-sm @md:text-base">{body}</span>
      </span>
      <span className="mt-4 flex gap-2">
        <span className="h-6 w-18 rounded-control bg-primary" />
        <span className="h-6 w-16 rounded-control border border-input bg-surface" />
      </span>
    </>
  );
}

/** A landing page's hero on the pulli field. */
function PulliScene() {
  return (
    <PulliField columns={22} rows={10} className={heroBox}>
      <HeroOverBackground title={heroSample.title} body={heroSample.body} />
    </PulliField>
  );
}

/** A landing page's hero on a background, filling the card. */
const heroBox = "absolute inset-0 flex flex-col items-center justify-center px-6 pt-9";

/** A landing page's hero in the morning light. */
function DawnRaysScene() {
  return (
    <DawnRays fadeIn={false} className={heroBox}>
      <HeroOverBackground title="Good morning" body="Your whole week, ready when you are." />
    </DawnRays>
  );
}

/** An integrations section: two tools on each side, joined to the product in the middle. */
function BeamLinesScene() {
  const ends = [useRef(null), useRef(null), useRef(null), useRef(null)] as const;
  const hub = useRef(null);
  const side = (first: 0 | 2) => (
    <span className="flex flex-col gap-10">
      {([first, first + 1] as (0 | 1 | 2 | 3)[]).map((index) => (
        <span
          key={index}
          ref={ends[index]}
          className="grid size-11 place-items-center rounded-card border border-border bg-surface text-foreground shadow-raised"
        >
          <WordmarkGlyph id={(sampleLogos[index] as (typeof sampleLogos)[number]).id} />
        </span>
      ))}
    </span>
  );
  return (
    <BeamLines
      pairs={ends.map((end) => [end, hub] as const)}
      className="absolute inset-0 flex flex-col justify-center gap-7 px-8"
    >
      <span data-quiet="" className="flex flex-col items-center gap-1 text-center">
        <span className="font-semibold text-foreground text-xl tracking-tight @md:text-2xl">
          Works with your tools
        </span>
        <span className="text-muted-foreground text-sm">Connect once and stay in step.</span>
      </span>
      <span className="flex items-center justify-between">
        {side(0)}
        <span
          ref={hub}
          className="rounded-card border border-border bg-surface px-4 py-3 font-semibold text-foreground text-sm shadow-raised"
        >
          Your app
        </span>
        {side(2)}
      </span>
    </BeamLines>
  );
}

/** A landing page's hero under a clear night sky. */
function StarStreaksScene() {
  return (
    <StarStreaks count={20} className={heroBox}>
      <HeroOverBackground title="Make a wish" body="Ship it tonight and sleep well." />
    </StarStreaks>
  );
}

/** A landing page's hero under drifting powder. */
function PowderDriftScene() {
  return (
    <PowderDrift intro="none" className={heroBox}>
      <HeroOverBackground title="Made by hand" body="A new pattern every morning." />
    </PowderDrift>
  );
}

/** A studio's hero in a wash of colour. */
function ColourWashScene() {
  return (
    <ColourWash className={heroBox}>
      <HeroOverBackground title="In full colour" body="Your own theme, folded like silk." />
    </ColourWash>
  );
}

/** A landing page's hero at first light. */
function DawnGlowScene() {
  return (
    <DawnGlow className={heroBox}>
      <HeroOverBackground title="Up with the sun" body="Your whole day, at first light." />
    </DawnGlow>
  );
}

/** A landing page's hero on a kolam that fades out at the edges. */
function QuietPatternScene() {
  return (
    <Pattern preset="threshold" className={heroBox}>
      <HeroOverBackground title="Quietly set" body="Texture that stays out of the way." />
    </Pattern>
  );
}

/** A landing page's hero on a grainy gradient. */
function GrainScene() {
  return (
    <Grain opacity={14} className={`${heroBox} bg-linear-to-br from-background to-accent-subtle`}>
      <HeroOverBackground title="Shot on film" body="A little grain over a smooth colour." />
    </Grain>
  );
}

/** A craft studio's hero: a kolam draws itself behind the headline. */
function SikkuWeaveScene() {
  return (
    <SikkuWeave className={heroBox}>
      <HeroOverBackground
        title="Drawn by hand, one line at a time"
        body="Classes in kolam and rangoli, every weekend in the old town."
      />
    </SikkuWeave>
  );
}

/** A tile maker's hero: a floor of kolams redraws in waves under the headline. */
function KolamTilesScene() {
  return (
    <KolamTiles className={heroBox}>
      <HeroOverBackground
        title="Floors with a pattern of their own"
        body="Cement tiles pressed by hand, made to order in forty colours."
      />
    </KolamTiles>
  );
}

/** A weaver's shop, with strips of silk behind the headline. */
function ZariBandsScene() {
  return (
    <ZariBands className={heroBox}>
      <HeroOverBackground
        title="Silk from the old looms"
        body="Every sari is woven to order, with real zari."
      />
    </ZariBands>
  );
}

/** Cloth shown in pulli dots behind a headline. */
function PulliReliefScene() {
  return (
    <PulliRelief cell={6} className={heroBox}>
      <HeroOverBackground title="Woven at first light" body="One weaver, one loom, forty days." />
    </PulliRelief>
  );
}

/** A festival's hero, with liquid light moving behind the headline. */
function FluidScene() {
  return (
    <Fluid className={heroBox}>
      <HeroOverBackground
        title="Colour on the water at dusk"
        body="The temple tank festival, ten evenings of lamps and rangoli."
      />
    </Fluid>
  );
}

/** A sari shop's hero: cloth folds slowly behind the headline. */
function FabricFlowScene() {
  return (
    <FabricFlow className={heroBox}>
      <HeroOverBackground
        title="Six yards, woven by hand"
        body="New silks from Kanchipuram, in store this week."
      />
    </FabricFlow>
  );
}

/** A music festival's hero: lines stream behind the headline. */
function KolamFlowScene() {
  return (
    <KolamFlow className={heroBox}>
      <HeroOverBackground
        title="Two weeks of the Margazhi season"
        body="Every sabha, every evening, in one calendar."
      />
    </KolamFlow>
  );
}

/** A restaurant's hero: embers glow behind the headline. */
function EmberFieldScene() {
  return (
    <EmberField className={heroBox}>
      <HeroOverBackground
        title="Cooked slowly, over wood"
        body="Dinner from seven. Ask for a table by the fire."
      />
    </EmberField>
  );
}

/** A travel story's photo, rippling under the pointer. */
function ImageRippleScene() {
  return (
    <span className="absolute inset-0 flex items-center justify-center p-6">
      <ImageRipple src="/samples/images/shore.webp" alt="" className="h-full w-full rounded-card" />
    </span>
  );
}

/** A studio's slides, each on its own ground, pulled in under a bend of glass. */
function ImageMorphScene() {
  return (
    <span className="absolute inset-0 flex items-center justify-center p-6">
      <ImageMorph
        images={morphSlides}
        transition="bend"
        label="Slides"
        tabIndex={-1}
        className="h-full w-full rounded-card"
      />
    </span>
  );
}

/** A film festival's posters, wringing in and out of a column as the card plays. */
function PosterTwistScene() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <PosterTwist
        items={posterSamples}
        label="Posters"
        tabIndex={-1}
        speed={1}
        width={180}
        height={220}
        gap={16}
        className="h-full w-full"
      />
    </span>
  );
}

/** A launch page's hero: a beam splits into the brand's colours. */
function SpectrumScene() {
  return (
    <Spectrum className={heroBox}>
      <HeroOverBackground title="One idea, every colour" body="Launch week starts on Monday." />
    </Spectrum>
  );
}

/** A conference's hero: light comes down the hall toward the headline. */
function LightCorridorScene() {
  return (
    <LightCorridor className={heroBox}>
      <HeroOverBackground title="Walk in at nine" body="Two days of talks in the old mill." />
    </LightCorridor>
  );
}

/** An assistant at work: the orb shows that it is listening. */
function GlowOrbScene() {
  return (
    <GlowOrb
      state="listening"
      className="absolute inset-0 flex flex-col items-center justify-end gap-3 p-5"
    >
      <span data-quiet="" className="flex flex-col items-center gap-0.5 text-center">
        <span className="font-semibold text-foreground @md:text-lg">Listening…</span>
        <span className="text-muted-foreground text-sm">Ask about an order or a refund.</span>
      </span>
      <span className="flex h-9 w-2/3 items-center justify-between rounded-control border border-input bg-surface px-3">
        <Bar w="w-24" />
        <span className="size-4 rounded-full bg-primary" />
      </span>
    </GlowOrb>
  );
}

/** A security product's hero: the arm finds each server as it passes. */
function ScanSweepScene() {
  return (
    <ScanSweep className={heroBox}>
      <HeroOverBackground
        title="Every server, watched"
        body="Know in seconds when one goes quiet."
      />
    </ScanSweep>
  );
}

/** A concert's hero: the lamps round the stage are lit one after another. */
function LampRingsScene() {
  return (
    <LampRings className={heroBox}>
      <HeroOverBackground
        title="The lamps are lit"
        body="An evening of music by the temple tank."
      />
    </LampRings>
  );
}

/** A shop's launch: a beam of light lands on the new plan's card and pours over it. */
function LightPourScene() {
  return (
    <LightPour className="absolute inset-0 flex items-end justify-center px-6 pb-6">
      <span data-quiet="" className="absolute top-4 left-4 flex max-w-40 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">{pourSample.kicker}</span>
        <span className="font-semibold text-foreground text-sm">{pourSample.heading}</span>
      </span>
      <Card data-light-target="" padding="md" className="w-full max-w-72">
        <CardHeader>
          <Badge variant="accent" className="w-fit">
            {pourSample.badge}
          </Badge>
          <CardTitle>{pourSample.title}</CardTitle>
          <CardDescription>{pourSample.body}</CardDescription>
        </CardHeader>
        <CardFooter className="justify-between">
          <span className="font-semibold text-foreground">{pourSample.price}</span>
          <Button size="sm">{pourSample.action}</Button>
        </CardFooter>
      </Card>
    </LightPour>
  );
}

/** A tile maker's hero: a floor of glossy tiles rolls beyond the headline. */
function ReliefTilesScene() {
  return (
    <ReliefTiles className={heroBox}>
      <HeroOverBackground title="Laid by hand" body="Floors that catch the evening light." />
    </ReliefTiles>
  );
}

/** A weather app's hero: one bolt stands beyond the headline. */
function MonsoonBoltScene() {
  return (
    <MonsoonBolt className={heroBox}>
      <HeroOverBackground title="The rains are here" body="Know an hour before it pours." />
    </MonsoonBolt>
  );
}

/** A festival page's hero: a rangoli turns behind the greeting. */
function RangoliMandalaScene() {
  return (
    <RangoliMandala className={heroBox}>
      <HeroOverBackground title="Happy Onam" body="Ten days of flowers at the front door." />
    </RangoliMandala>
  );
}

/** A shop's welcome section: a kolam at its threshold. */
function KolamBorderScene() {
  return (
    <KolamBorder className={heroBox}>
      <HeroOverBackground title="Welcome in" body="Fresh flowers and filter coffee from six." />
    </KolamBorder>
  );
}

/** A stargazing trip's hero: stars join into kolams overhead. */
function StarKolamScene() {
  return (
    <StarKolam className={heroBox}>
      <HeroOverBackground title="Sleep under the stars" body="Two nights on the Kolli hills." />
    </StarKolam>
  );
}

/** A neighbourhood app's hero: dots find each other and join. */
function PulliNetworkScene() {
  return (
    <PulliNetwork className={heroBox}>
      <HeroOverBackground title="Meet your street" body="Borrow a ladder, share a ride." />
    </PulliNetwork>
  );
}

/** A wedding invitation: petals fall past the names. */
function PetalDriftScene() {
  return (
    <PetalDrift className={heroBox}>
      <HeroOverBackground title="Meera & Arjun" body="Saturday at eleven, under the neem tree." />
    </PetalDrift>
  );
}

/** A festival greeting: a row of lamps under the words. */
function DiyaLightsScene() {
  return (
    <DiyaLights className={heroBox}>
      <HeroOverBackground title="Happy Karthigai" body="A lamp for every window tonight." />
    </DiyaLights>
  );
}

/** A weather app's hero: rain lands behind the forecast. */
function RainRipplesScene() {
  return (
    <RainRipples className={heroBox}>
      <HeroOverBackground title="Rain by four" body="Take the umbrella with the bent handle." />
    </RainRipples>
  );
}

/** A travel page's hero: the sky goes from dawn to dusk behind it. */
function DaySkyScene() {
  return (
    <DaySky cycle={20} className={heroBox}>
      <HeroOverBackground title="Up before the sun" body="Dawn walks in the tea hills." />
    </DaySky>
  );
}

/** A weavers' co-op shop: cloth fills the hero row by row. */
function LoomWeaveScene() {
  return (
    <LoomWeave speed="fast" className={heroBox}>
      <HeroOverBackground title="Woven in Kanchipuram" body="Forty looms, one street." />
    </LoomWeave>
  );
}

/** A textile shop's hero: blocks stamp the cloth behind the headline. */
function BlockPrintScene() {
  return (
    <BlockPrint once={false} size={52} className={heroBox}>
      <HeroOverBackground title="Printed by hand" body="Every length is stamped twice." />
    </BlockPrint>
  );
}

/** A homeware sale's hero: ikat cushions, ikat background. */
function IkatBandsScene() {
  return (
    <IkatBands size={70} className={heroBox}>
      <HeroOverBackground
        title="New in from Pochampally"
        body="Cushions, runners and one long bolster."
      />
    </IkatBands>
  );
}

/** A heritage hotel's hero: light falls through a carved screen. */
function JaliLightScene() {
  return (
    <JaliLight className={heroBox}>
      <HeroOverBackground title="Rooms round a courtyard" body="Built in 1780, quiet ever since." />
    </JaliLight>
  );
}

/** A home stay's hero: the floor is laid tile by tile. */
function AthangudiTilesScene() {
  return (
    <AthangudiTiles once={false} size={56} className={heroBox}>
      <HeroOverBackground title="A house in Karaikudi" body="Six rooms, one long verandah." />
    </AthangudiTiles>
  );
}

/** A trekking club's hero: a hill map behind the headline. */
function ContourLinesScene() {
  return (
    <ContourLines className={heroBox}>
      <HeroOverBackground
        title="Forty trails, one map"
        body="Every path in the Nilgiris, walked and measured."
      />
    </ContourLines>
  );
}

/** A type foundry's hero: letters gather into a word under the headline. */
function GlyphFieldScene() {
  return (
    <GlyphField text="kolam" className={heroBox}>
      <HeroOverBackground
        title="Type that says where it is from"
        body="Nine families, four scripts."
      />
    </GlyphField>
  );
}

/** A developer tool's hero: the grid lights up where the pointer goes. */
function InteractiveGridScene() {
  return (
    <InteractiveGrid className={heroBox}>
      <HeroOverBackground title="Every cell is an API" body="Read it, write it, watch it change." />
    </InteractiveGrid>
  );
}

/** A music school's hero: lines swell behind the headline. */
function RippleLinesScene() {
  return (
    <RippleLines preset="veena-strings" className={heroBox}>
      <HeroOverBackground
        title="Learn the veena"
        body="One teacher, six students, every Saturday."
      />
    </RippleLines>
  );
}

/** A developer conference's hero: the floor runs to the horizon. */
function PerspectiveGridScene() {
  return (
    <PerspectiveGrid scan className={heroBox}>
      <HeroOverBackground
        title="Two days in Chennai"
        body="Thirty talks on building for the web."
      />
    </PerspectiveGrid>
  );
}

/** A logistics company's hero: blocks rise and fall behind the headline. */
function IsometricCubesScene() {
  return (
    <IsometricCubes followPointer size={72} className={heroBox}>
      <HeroOverBackground
        title="Every crate, accounted for"
        body="From the dock to the doorstep."
      />
    </IsometricCubes>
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
        <Marquee
          label="Customer logos"
          tabIndex={-1}
          gap="sm"
          edges="fade"
          className="rounded-none"
        >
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
function GlowScene({ playing }: SceneProps) {
  const plan = (chosen: boolean, index: number) => (
    <GlowCard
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
    </GlowCard>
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
function RollScene() {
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
                  <NumberRoll value={1284} from={1248} locale="en-US" />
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

/** The bar along the top of the made-up app: its name, two links and an avatar. */
function AppBar() {
  return (
    <div className="flex h-8 shrink-0 items-center gap-2.5 border-border border-b px-3.5">
      <Bar w="w-9" tone="strong" />
      <span className="ms-auto flex items-center gap-2.5">
        <Bar w="w-6" />
        <Bar w="w-6" />
        <span className="size-4 rounded-full bg-border" />
      </span>
    </div>
  );
}

/** The app's theme settings, with a card where the effect shows what is happening. */
function SettingsPage({ children }: { children: ReactNode }) {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <AppBar />
      <div className="flex min-h-0 flex-1 gap-3 p-3.5">
        <div className="flex w-16 shrink-0 flex-col gap-2.5 pt-1 @max-2xs:hidden">
          <Bar w="w-12" tone="strong" />
          <Bar w="w-10" />
          <Bar w="w-11" />
          <Bar w="w-9" />
        </div>
        <div className="flex max-w-60 flex-1 flex-col items-center gap-2 self-start rounded-card border border-border bg-surface px-3 pt-4 pb-3.5">
          {children}
        </div>
      </div>
    </Browser>
  );
}

/**
 * The theme being published, the spinner turning beside the words; its button stops and starts
 * it. The turn is essential motion, so it goes on (slower) when motion is reduced; the poster
 * holds it paused instead.
 */
function SpinnerScene({ playing }: SceneProps) {
  const [busy, setBusy] = useState(true);
  return (
    <SettingsPage>
      <span
        data-poster={playing ? undefined : ""}
        className="flex h-10 items-center data-poster:[&_*]:[animation-play-state:paused]"
      >
        {busy ? (
          <KolamSpinner size={40} delay={0} label="Publishing theme" />
        ) : (
          <Bar w="w-16" tone="strong" />
        )}
      </span>
      <span className="font-semibold text-foreground text-xs">
        {busy ? "Publishing theme…" : "Draft saved"}
      </span>
      <Button
        size="sm"
        variant={busy ? "outline" : "default"}
        className="mt-1.5"
        onClick={() => setBusy((on) => !on)}
      >
        {busy ? "Cancel" : "Publish theme"}
      </Button>
    </SettingsPage>
  );
}

/** The theme published: the loop traces, then the check inside it. Its button draws it again. */
function CheckScene({ playing }: SceneProps) {
  const [presses, setPresses] = useState(0);
  return (
    <SettingsPage>
      {/* Said aloud only once someone has pressed the button, not as the page loads. */}
      <span className="flex" aria-hidden={presses === 0 ? "true" : undefined}>
        <MotionConfig reducedMotion={playing ? "user" : "always"}>
          <KolamCheck
            key={`${playing ? "playing" : "poster"} ${presses}`}
            size={40}
            label="Theme published"
          />
        </MotionConfig>
      </span>
      <span className="font-semibold text-foreground text-xs">Theme published</span>
      <Button size="sm" className="mt-1.5" onClick={() => setPresses((count) => count + 1)}>
        Publish again
      </Button>
    </SettingsPage>
  );
}

/**
 * An empty projects page, its pattern traced a quarter of the way round. Its button starts a
 * project, which completes the pattern, and then clears the page again.
 */
function PatternScene({ playing }: SceneProps) {
  const [started, setStarted] = useState(false);
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <AppBar />
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-5 pb-10 text-center">
        <MotionConfig reducedMotion={playing ? "user" : "always"}>
          <KolamPattern
            key={`${playing ? "playing" : "poster"} ${started}`}
            name="lotus"
            animate
            unfinished={!started}
            className="size-12"
          />
        </MotionConfig>
        <span className="mt-2 font-semibold text-foreground text-xs">
          {started ? "Your first project" : "No projects yet"}
        </span>
        <span className="text-[0.6875rem] text-muted-foreground leading-snug">
          {started ? "The pattern is complete." : "Start one and it will show here."}
        </span>
        <Button
          size="sm"
          variant={started ? "outline" : "default"}
          className="mt-2"
          onClick={() => setStarted((on) => !on)}
        >
          {started ? "Clear" : "New project"}
        </Button>
      </div>
    </Browser>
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
  /**
   * The poster is a moment part way through the effect, which the scene holds itself. Others are
   * the effect finished, held by the gallery.
   */
  held?: boolean;
}

/** Every effect's gallery scene, by registry item name. */
export const galleryScenes: Readonly<Record<string, GalleryScene>> = {
  ...cardScenes,
  ...depthScenes,
  ...feedbackScenes,
  ...galleryItemScenes,
  ...interactionScenes,
  ...navScenes,
  ...textScenes,
  // A wave crosses the field and every dot is at rest again.
  "pulli-field": { Scene: PulliScene, plays: 3000 },
  // One whole loop of the six wordmarks (--duration-loop each), back where it started.
  "dawn-rays": { Scene: DawnRaysScene, plays: 6000 },
  // Two lights along each line.
  "beam-lines": { Scene: BeamLinesScene, plays: 6000 },
  "star-streaks": { Scene: StarStreaksScene, plays: 8000 },
  "powder-drift": { Scene: PowderDriftScene, plays: 6000 },
  // A third of a drift across the box.
  "colour-wash": { Scene: ColourWashScene, plays: 6000 },
  "dawn-glow": { Scene: DawnGlowScene, plays: 6000 },
  // These two never move.
  pattern: { Scene: QuietPatternScene, plays: 1600 },
  grain: { Scene: GrainScene, plays: 1600 },
  "sikku-weave": { Scene: SikkuWeaveScene, plays: 9000 },
  "kolam-tiles": { Scene: KolamTilesScene, plays: 8000 },
  fluid: { Scene: FluidScene, plays: 8000 },
  "fabric-flow": { Scene: FabricFlowScene, plays: 7000 },
  "zari-bands": { Scene: ZariBandsScene, plays: 8000 },
  "pulli-relief": { Scene: PulliReliefScene, plays: 8000 },
  "kolam-flow": { Scene: KolamFlowScene, plays: 7000 },
  "ember-field": { Scene: EmberFieldScene, plays: 7000 },
  "image-ripple": { Scene: ImageRippleScene, plays: 5000 },
  "image-morph": { Scene: ImageMorphScene, plays: 5000 },
  "poster-twist": { Scene: PosterTwistScene, plays: 8000 },
  spectrum: { Scene: SpectrumScene, plays: 7000 },
  "light-corridor": { Scene: LightCorridorScene, plays: 7000 },
  "glow-orb": { Scene: GlowOrbScene, plays: 7000 },
  "scan-sweep": { Scene: ScanSweepScene, plays: 8000 },
  "lamp-rings": { Scene: LampRingsScene, plays: 8000 },
  "light-pour": { Scene: LightPourScene, plays: 8000 },
  "monsoon-bolt": { Scene: MonsoonBoltScene, plays: 8000 },
  "relief-tiles": { Scene: ReliefTilesScene, plays: 8000 },
  "rangoli-mandala": { Scene: RangoliMandalaScene, plays: 8000 },
  "kolam-border": { Scene: KolamBorderScene, plays: 5000 },
  "star-kolam": { Scene: StarKolamScene, plays: 9000 },
  "pulli-network": { Scene: PulliNetworkScene, plays: 8000 },
  "petal-drift": { Scene: PetalDriftScene, plays: 8000 },
  "diya-lights": { Scene: DiyaLightsScene, plays: 7000 },
  "rain-ripples": { Scene: RainRipplesScene, plays: 7000 },
  "day-sky": { Scene: DaySkyScene, plays: 9000 },
  "loom-weave": { Scene: LoomWeaveScene, plays: 9000 },
  "block-print": { Scene: BlockPrintScene, plays: 7000 },
  "ikat-bands": { Scene: IkatBandsScene, plays: 8000 },
  "jali-light": { Scene: JaliLightScene, plays: 8000 },
  "athangudi-tiles": { Scene: AthangudiTilesScene, plays: 7000 },
  "contour-lines": { Scene: ContourLinesScene, plays: 8000 },
  "glyph-field": { Scene: GlyphFieldScene, plays: 12000 },
  "interactive-grid": { Scene: InteractiveGridScene, plays: 8000 },
  "ripple-lines": { Scene: RippleLinesScene, plays: 8000 },
  "perspective-grid": { Scene: PerspectiveGridScene, plays: 8000 },
  "isometric-cubes": { Scene: IsometricCubesScene, plays: 8000 },
  marquee: { Scene: MarqueeScene, plays: 9600 },
  // One pass of the pointer, ending where it rests.
  "glow-card": { Scene: GlowScene, plays: 3000 },
  // Two sweeps of the sheen.
  "text-shimmer": { Scene: ShimmerScene, plays: 3200 },
  // The roll (--duration-tick) and a moment on the new total.
  "number-roll": { Scene: RollScene, plays: 1600 },
  // The command, typed one character per --duration-fast.
  typewriter: { Scene: TypewriterScene, plays: 3600 },
  // Two turns of the loop (--duration-loop each), ending where the poster holds it.
  "kolam-spinner": { Scene: SpinnerScene, plays: 3200 },
  // The loop and then the check (--duration-slower and --duration-base), and a moment drawn.
  "kolam-check": { Scene: CheckScene, plays: 1600 },
  // The quarter of the line traced over --duration-trace, and a moment on it.
  "kolam-pattern": { Scene: PatternScene, plays: 1600 },
};
