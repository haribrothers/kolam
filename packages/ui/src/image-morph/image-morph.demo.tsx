import { ImageMorph } from ".";

const slides = [
  {
    src: "/samples/images/shore.webp",
    alt: "Waves on a black sand beach",
    title: "Black sand at dawn",
    ground: "chart-2",
  },
  {
    src: "/samples/images/fern.webp",
    alt: "A fern unfurling in a forest",
    title: "The forest opens",
    ground: "chart-4",
  },
  {
    src: "/samples/images/cliffs.webp",
    alt: "A walker on sea cliffs",
    title: "Walk the edge",
    ground: "chart-3",
  },
];

export function ImageMorphDemo() {
  return (
    <ImageMorph
      images={slides}
      transition="bend"
      label="Trail stories"
      className="aspect-video w-full max-w-3xl"
    />
  );
}
