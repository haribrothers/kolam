"use client";

import { MarqueeWall } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/snow-leopard.webp", alt: "A snow leopard on rocks" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora" },
].map((photo) => ({ ...photo, href: photo.src }));

export function MarqueeWallDemo() {
  return (
    <MarqueeWall
      items={photos}
      label="Photos from the road"
      className="max-w-4xl"
      // This example stays where it is. Without it, a picture opens its link.
      onClick={(event) => event.preventDefault()}
    />
  );
}
