import { HelixGallery } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
];

const looks = {
  "facing: viewer": {},
  "facing: outward": { facing: "outward", perTurn: 10 },
  "line: on": { line: true, perTurn: 6, rise: 72 },
  "mono: on": { mono: true, aspect: "landscape" },
} as const;

/** The spiral with its cards both ways round, with its line and in black and white, at rest. */
export function HelixGalleryStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-6">
      {Object.entries(looks).map(([name, look]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <HelixGallery
            items={photos}
            label={`Walks, ${name}`}
            move="drag"
            {...look}
            className="h-110"
          />
        </section>
      ))}
    </div>
  );
}
