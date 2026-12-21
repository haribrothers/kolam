import { PosterTwist } from ".";

const posters = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora" },
];

/** The column at rest: one column, three columns, and one poster on its own. */
export function PosterTwistStates() {
  return (
    <div className="grid max-w-5xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">one column</p>
        <PosterTwist items={posters} width={200} height={260} className="h-96" />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">preset: temple-scroll</p>
        <PosterTwist
          items={posters}
          preset="temple-scroll"
          width={90}
          height={120}
          className="h-96"
        />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">one poster</p>
        <PosterTwist items={posters.slice(0, 1)} width={200} height={260} className="h-96" />
      </section>
    </div>
  );
}
