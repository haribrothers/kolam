"use client";

import { CoverRail } from "@internal/ui/components/cover-rail";
import { DepthRail } from "@internal/ui/components/depth-rail";
import { ExpandingRow } from "@internal/ui/components/expanding-row";
import { HelixGallery } from "@internal/ui/components/helix-gallery";
import { HorizontalScroll } from "@internal/ui/components/horizontal-scroll";
import { MarqueeWall } from "@internal/ui/components/marquee-wall";
import { MasonryGrid } from "@internal/ui/components/masonry-grid";
import { Orbit } from "@internal/ui/components/orbit";
import { PulliGlobe } from "@internal/ui/components/pulli-globe";
import { RingCarousel } from "@internal/ui/components/ring-carousel";
import { ScrollCards } from "@internal/ui/components/scroll-cards";
import { ScrollGrow } from "@internal/ui/components/scroll-grow";
import { ScrollProgress } from "@internal/ui/components/scroll-progress";
import { ScrollTilt } from "@internal/ui/components/scroll-tilt";
import { SphereGallery } from "@internal/ui/components/sphere-gallery";
import { StickyReveal } from "@internal/ui/components/sticky-reveal";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import * as content from "../../../lib/gallery-content";
import { Bookings, houseCards, journeyPanels, Mark, tools } from "../gallery-parts";
import type { GalleryScene, SceneProps } from "./scenes";

/**
 * The carousels, galleries and scroll effects in small product scenes. Each uses the effect's own
 * component.
 */

/** A year of walks on a drum that turns by itself. */
function RingScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <RingCarousel
        items={content.walks}
        label="A year of walks"
        cardWidth={116}
        speed={24}
        intro="none"
      />
    </div>
  );
}

/** A shelf of records that goes through them one by one. */
function CoverScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <CoverRail
        items={content.records}
        label="New records"
        cardWidth={132}
        gap={16}
        defaultIndex={3}
        autoplay
        interval={1.5}
      />
    </div>
  );
}

/** Places to stay that step forward one by one. */
function DepthScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <DepthRail
        items={content.stays}
        label="Places to stay"
        cardWidth={136}
        spacing={150}
        spread={56}
        autoplay
        interval={1.5}
      />
    </div>
  );
}

/** The tools a product works with, going round it. */
function OrbitScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <Orbit
        items={tools.slice(0, 6)}
        label="Works with"
        path="ellipse"
        radius={120}
        itemSize={44}
        speed={2}
        center={<Mark className="size-14" />}
      />
    </div>
  );
}

/** A wall of photos that leans and drifts past. */
function WallScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <MarqueeWall
        items={content.photos}
        label="Photos from the road"
        gap={12}
        speed="fast"
        className="h-full"
      />
    </div>
  );
}

/** Houses that open one after another. */
function RowScene(_: SceneProps) {
  const [open, setOpen] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setOpen((was) => (was + 1) % 4), 1200);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="absolute inset-0 grid place-items-center p-6">
      <ExpandingRow
        key="houses"
        items={content.houses.slice(0, 4)}
        label="Houses to stay in"
        defaultOpen={open}
        gap={6}
        className="h-full"
      />
    </div>
  );
}

/** A year of walks that climbs a spiral. */
function HelixScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <HelixGallery
        items={content.album.map((walk) => ({ src: walk.src, alt: walk.alt }))}
        label="A year of walks"
        turns={1.5}
        speed={0.8}
        className="h-full"
      />
    </div>
  );
}

/** The dome around the workshop, gathering. */
function DomeScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <SphereGallery
        images={content.courtyard}
        label="Around the workshop"
        fit={1.3}
        className="h-full"
      />
    </div>
  );
}

/** A workshop's orders, crossing the world. */
function GlobeScene(_: SceneProps) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <PulliGlobe
        points={content.cities}
        arcs={content.shipments}
        label="Where our customers are"
        speed="normal"
        className="h-full"
      />
    </div>
  );
}

/** Prints that rise in, then spring together as the shop is filtered. */
function PrintsScene({ playing }: SceneProps) {
  const [some, setSome] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setSome((was) => !was), 2000);
    return () => clearInterval(timer);
  }, [playing]);
  const prints = content.prints.slice(0, 9);
  return (
    <div className="absolute inset-0 overflow-hidden p-5">
      <MasonryGrid
        items={some ? prints.filter(({ kind }) => kind !== "City") : prints}
        label="Prints for sale"
        openOnClick={false}
        captions="none"
        gap={8}
      />
    </div>
  );
}

/**
 * A small page that scrolls down and back by itself while its card plays, for the scroll effects.
 * It rests at `rest`, the share of the way where the effect shows best.
 */
function Page({ playing, rest = 0.5, children }: PageProps) {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = page.current;
    if (!node) return;
    const room = () => node.scrollHeight - node.clientHeight;
    node.scrollTop = room() * rest;
    if (!playing) return;
    let frame = 0;
    const began = performance.now();
    const turn = (now: number) => {
      const share = (1 - Math.cos(((now - began) / 6000) * Math.PI * 2)) / 2;
      node.scrollTop = room() * share;
      frame = requestAnimationFrame(turn);
    };
    frame = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame);
  }, [playing, rest]);
  return (
    <div
      ref={page}
      inert
      className="pointer-events-none absolute inset-0 overflow-y-auto [scrollbar-width:none]"
    >
      {children(page)}
    </div>
  );
}
interface PageProps extends SceneProps {
  rest?: number;
  children: (page: RefObject<HTMLDivElement | null>) => ReactNode;
}

/** A long read with its line through the pulli dots. */
function ProgressScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement | null>(null);
  return (
    <>
      <Page playing={playing}>
        {(page) => {
          box.current = page.current;
          return (
            <div className="flex flex-col gap-3 px-8 pt-10 pb-8">
              <p className="m-0 font-semibold text-foreground text-xl">{content.essay.title}</p>
              {content.essay.parts.map(({ text }) => (
                <p key={text} className="m-0 text-muted-foreground text-sm leading-relaxed">
                  {text}
                </p>
              ))}
            </div>
          );
        }}
      </Page>
      <ScrollProgress target={box} preset="pulli-path" />
    </>
  );
}

/** Steps passing their pinned picture. */
function StepsScene({ playing }: SceneProps) {
  return (
    <Page playing={playing}>
      {() => <StickyReveal steps={content.staySteps} effect="wipe" className="px-6" />}
    </Page>
  );
}

/** Houses piling up as the page scrolls. */
function PileScene({ playing }: SceneProps) {
  return (
    <Page playing={playing} rest={0.8}>
      {() => (
        <div className="px-10 pt-16">
          <ScrollCards>{houseCards("h-24")}</ScrollCards>
        </div>
      )}
    </Page>
  );
}

/** A year of walks going by sideways. */
function JourneyScene({ playing }: SceneProps) {
  return (
    <Page playing={playing}>
      {() => (
        <HorizontalScroll label="A year of walks" gap={16}>
          {journeyPanels("h-32")}
        </HorizontalScroll>
      )}
    </Page>
  );
}

/** A cabin that grows from a card to the whole page. */
function GrowScene({ playing }: SceneProps) {
  return (
    <Page playing={playing} rest={0.35}>
      {() => (
        <ScrollGrow title="Past the last road">
          <img src={content.stays[0].src} alt={content.stays[0].alt} />
        </ScrollGrow>
      )}
    </Page>
  );
}

/** A bookings screen that stands up as it scrolls in. */
function TiltScene({ playing }: SceneProps) {
  return (
    <Page playing={playing} rest={0.6}>
      {() => (
        <div className="px-8 pt-60 pb-10">
          <ScrollTilt preset="roof-tilt">
            <Bookings />
          </ScrollTilt>
        </div>
      )}
    </Page>
  );
}

export const galleryItemScenes: Readonly<Record<string, GalleryScene>> = {
  "ring-carousel": { Scene: RingScene, plays: 5000 },
  "cover-rail": { Scene: CoverScene, plays: 5000 },
  "depth-rail": { Scene: DepthScene, plays: 5000 },
  orbit: { Scene: OrbitScene, plays: 6000 },
  "marquee-wall": { Scene: WallScene, plays: 6000 },
  "expanding-row": { Scene: RowScene, plays: 5000 },
  "masonry-grid": { Scene: PrintsScene, plays: 6000 },
  "helix-gallery": { Scene: HelixScene, plays: 6000 },
  "pulli-globe": { Scene: GlobeScene, plays: 6000 },
  "sphere-gallery": { Scene: DomeScene, plays: 3000 },
  "scroll-progress": { Scene: ProgressScene, plays: 6000 },
  "sticky-reveal": { Scene: StepsScene, plays: 6000 },
  "scroll-cards": { Scene: PileScene, plays: 6000 },
  "horizontal-scroll": { Scene: JourneyScene, plays: 6000 },
  "scroll-grow": { Scene: GrowScene, plays: 6000 },
  "scroll-tilt": { Scene: TiltScene, plays: 6000 },
};
