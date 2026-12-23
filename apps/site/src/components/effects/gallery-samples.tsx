"use client";

import { CoverRail } from "@internal/ui/components/cover-rail";
import { DepthRail } from "@internal/ui/components/depth-rail";
import { ExpandingRow } from "@internal/ui/components/expanding-row";
import { MarqueeWall } from "@internal/ui/components/marquee-wall";
import { MasonryGrid } from "@internal/ui/components/masonry-grid";
import { Orbit } from "@internal/ui/components/orbit";
import { RingCarousel } from "@internal/ui/components/ring-carousel";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { type ReactNode, useState } from "react";
import * as content from "@/lib/gallery-content";
import type { ControlValues } from "@/lib/live-playground/controls";
import { Mark, tools } from "./gallery-parts";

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
      // On a line that crosses itself, seven never meet where eight would.
      items={values.path === "sikku" || values.path === "lotus" ? tools.slice(0, 7) : tools}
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
};
