import { PosterTwist } from ".";

const posters = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/snow-leopard.webp", alt: "A snow leopard on rocks" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
];

export function PosterTwistDemo() {
  return <PosterTwist items={posters} label="Our work" className="h-[36rem] w-full" />;
}
