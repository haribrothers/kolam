"use client";

import { CoverRail } from "@internal/ui/components/cover-rail";
import { DepthRail } from "@internal/ui/components/depth-rail";
import { RingCarousel } from "@internal/ui/components/ring-carousel";
import * as content from "../../../lib/gallery-content";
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

export const galleryItemScenes: Readonly<Record<string, GalleryScene>> = {
  "ring-carousel": { Scene: RingScene, plays: 5000 },
  "cover-rail": { Scene: CoverScene, plays: 5000 },
  "depth-rail": { Scene: DepthScene, plays: 5000 },
};
