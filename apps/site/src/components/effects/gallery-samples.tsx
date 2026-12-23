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
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { SphereGallery } from "@internal/ui/components/sphere-gallery";
import { StickyReveal } from "@internal/ui/components/sticky-reveal";
import { type ReactNode, useRef, useState } from "react";
import * as content from "@/lib/gallery-content";
import type { ControlValues } from "@/lib/live-playground/controls";
import { Bookings, houseCards, journeyPanels, Mark, tools } from "./gallery-parts";

/** The carousels, galleries and scroll effects as their playgrounds show them. */

interface TitledProps {
  over: string;
  title: string;
  /** Keeps the words where they are while what is under them changes its height. */
  top?: boolean;
  children: ReactNode;
}

/** The words over a carousel, as a page has them. */
function Titled({ over, title, top, children }: TitledProps) {
  return (
    <div
      className={`flex min-h-full w-full flex-col items-center gap-4 py-8 ${top ? "" : "justify-center"}`}
    >
      <div className="flex flex-col items-center gap-1 px-6 text-center">
        <p className="m-0 text-muted-foreground text-sm">{over}</p>
        <p className="m-0 font-semibold text-2xl text-foreground tracking-tight">{title}</p>
      </div>
      {children}
    </div>
  );
}

const kinds = ["All", "Coast", "Hills", "City"].map((kind) => ({ value: kind, label: kind }));

/** A print shop whose filter shows how the grid moves. */
function PrintShop(values: ControlValues) {
  const [kind, setKind] = useState<string>("All");
  return (
    <Titled over="Laterite Prints" title="On paper this month" top>
      <SegmentedControl options={kinds} value={kind} onValueChange={setKind} aria-label="Show" />
      <MasonryGrid
        {...values}
        items={kind === "All" ? content.prints : filtered[kind as keyof typeof filtered]}
        label="Prints for sale"
        className="max-w-4xl px-4"
      />
    </Titled>
  );
}
const only = (kind: string) => content.prints.filter((print) => print.kind === kind);
const filtered = { Coast: only("Coast"), Hills: only("Hills"), City: only("City") };

/** A long read in a box of its own, with the line along its edge. */
function Article(values: ControlValues) {
  const box = useRef<HTMLElement>(null);
  return (
    <div className="relative h-full min-h-100">
      <ScrollProgress {...values} target={box} />
      <section
        ref={box}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard.
        tabIndex={0}
        aria-label={content.essay.title}
        className="absolute inset-0 overflow-y-auto outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
      >
        <div className="mx-auto flex max-w-prose flex-col gap-8 px-8 py-16">
          <div className="flex flex-col gap-1">
            <p className="m-0 text-muted-foreground text-sm">{content.essay.over}</p>
            <p className="m-0 font-semibold text-3xl text-foreground tracking-tight">
              {content.essay.title}
            </p>
          </div>
          {content.essay.parts.map(({ title, text }) => (
            <div key={title} className="flex flex-col gap-2">
              <p className="m-0 font-medium text-foreground">{title}</p>
              <p className="m-0 text-muted-foreground leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/** A page's worth of room around a scroll effect, so all of it can be scrolled through. */
function Scrolled({ over, title, children }: Omit<TitledProps, "top">) {
  return (
    <div className="w-full">
      <div className="flex min-h-60 flex-col justify-center gap-1 px-6 py-16 text-center">
        <p className="m-0 text-muted-foreground text-sm">{over}</p>
        <p className="m-0 font-semibold text-3xl text-foreground tracking-tight">{title}</p>
        <p className="m-0 mt-4 text-muted-foreground text-sm">Scroll</p>
      </div>
      {children}
      <div className="grid min-h-60 place-items-center px-6 py-16 text-center text-muted-foreground text-sm">
        And the page goes on.
      </div>
    </div>
  );
}

/** The spiral in the middle of the preview, or with a page to scroll where the scroll moves it. */
function Album(values: ControlValues) {
  const scrolls =
    values.move === "scroll" ||
    values.move === "all" ||
    (values.move === undefined && values.preset === "wide-well");
  const spiral = (className: string) => (
    <HelixGallery {...values} items={content.album} label="A year of walks" className={className} />
  );
  return scrolls ? (
    <Scrolled over="Photo journal" title="A year of walks">
      {spiral("h-140")}
    </Scrolled>
  ) : (
    <div className="flex h-full min-h-120 w-full flex-col py-6">{spiral("min-h-0 flex-1")}</div>
  );
}

/** A dome of pictures, or a shop's shelves as a ball of links, filling the preview. */
function Dome(values: ControlValues) {
  const menu =
    values.mode === "menu" || (values.mode === undefined && values.preset === "lamp-menu");
  return (
    <div className="flex h-full min-h-120 w-full flex-col pb-6">
      <SphereGallery
        {...values}
        images={menu ? content.shelves : content.courtyard}
        label={menu ? "Shelves" : "Around the workshop"}
        className="min-h-0 flex-1 *:data-stage:rounded-none"
      />
    </div>
  );
}

export const gallerySamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "ring-carousel": (values) => (
    <Titled over="Photo journal" title="A year of walks">
      <RingCarousel {...values} items={content.walks} label="A year of walks" />
    </Titled>
  ),
  "cover-rail": (values) => (
    <Titled over="Banyan Records" title="New on the shelf">
      <CoverRail {...values} items={content.records} label="New records" defaultIndex={3} />
    </Titled>
  ),
  "depth-rail": (values) => (
    <Titled over="Laterite Stays" title="Somewhere quiet">
      <DepthRail {...values} items={content.stays} label="Places to stay" />
    </Titled>
  ),
  orbit: (values) => (
    <Orbit
      {...values}
      // A line that crosses itself has room for one fewer.
      items={values.path === "sikku" ? tools.slice(0, 7) : tools}
      label="Works with"
      center={<Mark className="size-16" />}
    />
  ),
  "marquee-wall": (values) => (
    <MarqueeWall
      {...values}
      items={content.photos}
      label="Photos from the road"
      className="h-full min-h-120"
    />
  ),
  "expanding-row": (values) => (
    <ExpandingRow {...values} items={content.houses} label="Houses to stay in" />
  ),
  "masonry-grid": (values) => <PrintShop {...values} />,
  "helix-gallery": (values) => <Album {...values} />,
  "pulli-globe": (values) => (
    <div className="flex h-full min-h-120 w-full flex-col pb-6">
      <PulliGlobe
        {...values}
        points={content.cities}
        arcs={content.shipments}
        label="Where our customers are"
        className="min-h-0 flex-1"
      />
    </div>
  ),
  "sphere-gallery": (values) => <Dome {...values} />,
  "scroll-progress": (values) => <Article {...values} />,
  "sticky-reveal": (values) => (
    <Scrolled over="Laterite Stays" title="How a stay works">
      <StickyReveal {...values} steps={content.staySteps} className="px-6" />
    </Scrolled>
  ),
  "scroll-cards": (values) => (
    <Scrolled over="Laterite Stays" title="Four quiet places">
      <div className="mx-auto max-w-xl px-6">
        <ScrollCards {...values}>{houseCards("h-48")}</ScrollCards>
      </div>
    </Scrolled>
  ),
  "horizontal-scroll": (values) => (
    <Scrolled over="Photo journal" title="A year of walks">
      <HorizontalScroll {...values} label="A year of walks">
        {journeyPanels("h-64")}
      </HorizontalScroll>
    </Scrolled>
  ),
  "scroll-grow": (values) => (
    <Scrolled over="Laterite Stays" title="Past the last road">
      <ScrollGrow {...values}>
        <img src={content.stays[0].src} alt={content.stays[0].alt} />
      </ScrollGrow>
    </Scrolled>
  ),
  "scroll-tilt": (values) => (
    <Scrolled over="Laterite Stays" title="Your week, on one page">
      <div className="mx-auto max-w-2xl px-6 pt-40 pb-40">
        <ScrollTilt {...values}>
          <Bookings />
        </ScrollTilt>
      </div>
    </Scrolled>
  ),
};
