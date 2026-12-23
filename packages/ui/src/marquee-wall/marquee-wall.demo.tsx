import { MarqueeWall } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", href: "#mountains" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", href: "#tram" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest", href: "#fern" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", href: "#shore" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool", href: "#pool" },
  { src: "/samples/images/snow-leopard.webp", alt: "A snow leopard on rocks", href: "#leopard" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", href: "#cliffs" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora", href: "#cabin" },
];

export function MarqueeWallDemo() {
  return <MarqueeWall items={photos} label="Photos from the road" className="max-w-4xl" />;
}
