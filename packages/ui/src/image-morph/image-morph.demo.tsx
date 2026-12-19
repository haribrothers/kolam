import { ImageMorph } from ".";

const images = [
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
];

export function ImageMorphDemo() {
  return (
    <ImageMorph images={images} label="Trail photos" className="h-72 max-w-3xl rounded-card" />
  );
}
