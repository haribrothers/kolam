import { RingCarousel } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
];

const shapes = ["drum", "garland", "wheel", "courtyard"] as const;

/** The ring in its four shapes, with pulli dots and with bent pictures, each at rest. */
export function RingCarouselStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-6">
      {shapes.map((shape) => (
        <section key={shape} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">shape: {shape}</p>
          <RingCarousel
            items={photos}
            label={`Walks, ${shape}`}
            shape={shape}
            cardWidth={128}
            autoplay="off"
            intro="none"
          />
        </section>
      ))}
      <section className="flex min-w-0 flex-col gap-2">
        <p className="caption text-muted-foreground">frame: dots</p>
        <RingCarousel
          items={photos}
          label="Walks, with dots"
          frame="dots"
          cardWidth={128}
          autoplay="off"
          intro="none"
        />
      </section>
      <section className="flex min-w-0 flex-col gap-2">
        <p className="caption text-muted-foreground">bend: 1</p>
        <RingCarousel
          items={photos}
          label="Walks, bent"
          bend={1}
          cardWidth={128}
          autoplay="off"
          intro="none"
        />
      </section>
    </div>
  );
}
