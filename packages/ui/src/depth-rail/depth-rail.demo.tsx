import { DepthRail } from ".";

const stays = [
  {
    src: "/samples/images/aurora.webp",
    alt: "A cabin under the aurora",
    caption: "Pine cabin, two nights",
  },
  {
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
    caption: "The pool house",
  },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", caption: "Cliff cottage" },
  {
    src: "/samples/images/tram.webp",
    alt: "A tram on a hill street",
    caption: "Rooms over the tram",
  },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", caption: "Beach huts" },
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", caption: "Base camp" },
];

export function DepthRailDemo() {
  return <DepthRail items={stays} label="Places to stay" />;
}
