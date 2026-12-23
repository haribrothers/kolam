import { MasonryGrid } from ".";

const photos = [
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", aspect: 0.75 },
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", aspect: 1.5 },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", aspect: 0.8 },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", aspect: 0.7 },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora", aspect: 1 },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest", aspect: 1.3 },
].map((photo, at) => ({ ...photo, title: photo.alt, text: `Print ${at + 1}, from ₹1,800` }));

export function MasonryGridDemo() {
  return <MasonryGrid items={photos} label="Prints for sale" className="max-w-3xl" />;
}
