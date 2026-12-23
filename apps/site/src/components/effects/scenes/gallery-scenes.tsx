"use client";

import { CoverRail } from "@internal/ui/components/cover-rail";
import { DepthRail } from "@internal/ui/components/depth-rail";
import { ExpandingRow } from "@internal/ui/components/expanding-row";
import { MarqueeWall } from "@internal/ui/components/marquee-wall";
import { Orbit } from "@internal/ui/components/orbit";
import { RingCarousel } from "@internal/ui/components/ring-carousel";
import { useEffect, useState } from "react";
import * as content from "../../../lib/gallery-content";
import { Mark, tools } from "../gallery-parts";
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

export const galleryItemScenes: Readonly<Record<string, GalleryScene>> = {
  "ring-carousel": { Scene: RingScene, plays: 5000 },
  "cover-rail": { Scene: CoverScene, plays: 5000 },
  "depth-rail": { Scene: DepthScene, plays: 5000 },
  orbit: { Scene: OrbitScene, plays: 6000 },
  "marquee-wall": { Scene: WallScene, plays: 6000 },
  "expanding-row": { Scene: RowScene, plays: 5000 },
};
