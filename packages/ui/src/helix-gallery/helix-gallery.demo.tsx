import { HelixGallery } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", caption: "Spiti, 5:40 am" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", caption: "The 28 uphill" },
  {
    src: "/samples/images/fern.webp",
    alt: "A fern unfurling in a forest",
    caption: "Silent Valley",
  },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", caption: "Tarkarli" },
  {
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
    caption: "Pool house",
  },
  { src: "/samples/images/snow-leopard.webp", alt: "A snow leopard on rocks", caption: "Hemis" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", caption: "Varkala on foot" },
  {
    src: "/samples/images/aurora.webp",
    alt: "A cabin under the aurora",
    caption: "Last night out",
  },
];

export function HelixGalleryDemo() {
  return <HelixGallery items={photos} label="A year of walks" className="h-140" />;
}
