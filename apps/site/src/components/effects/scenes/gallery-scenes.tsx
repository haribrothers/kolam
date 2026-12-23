"use client";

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

export const galleryItemScenes: Readonly<Record<string, GalleryScene>> = {
  "ring-carousel": { Scene: RingScene, plays: 5000 },
};
