import { MasonryGrid, type MasonryGridProps } from ".";

const photos = [
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", aspect: 0.8 },
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", aspect: 1.5 },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", aspect: 1 },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", aspect: 1 },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora", aspect: 1.4 },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest", aspect: 1 },
].map((photo) => ({ ...photo, title: photo.alt }));

const states: readonly [string, Partial<MasonryGridProps>][] = [
  ["columns: 3", {}],
  ["captions: always, columns: 2", { captions: "always", columns: 2 }],
  ["gap: 4, radius: 0", { gap: 4, radius: 0 }],
  ["openOnClick: off", { openOnClick: false, captions: "always" }],
];

/** The grid with two and three columns, with captions, close together, and as plain pictures. */
export function MasonryGridStates() {
  return (
    <div className="grid w-full max-w-5xl grid-cols-2 items-start gap-8">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <MasonryGrid items={photos} label={name} {...props} />
        </section>
      ))}
    </div>
  );
}
