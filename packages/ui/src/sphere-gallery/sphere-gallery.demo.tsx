import { SphereGallery } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", title: "Spiti, 5:40 am" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", title: "The 28 uphill" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest", title: "Silent Valley" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", title: "Tarkarli" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool", title: "Pool house" },
  { src: "/samples/images/snow-leopard.webp", alt: "A snow leopard on rocks", title: "Hemis" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", title: "Varkala on foot" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora", title: "Last night out" },
];

export function SphereGalleryDemo() {
  return <SphereGallery images={photos} label="A year of walks" className="h-140" />;
}
