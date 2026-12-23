import { CoverRail, type CoverRailProps } from ".";

const photos = [
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
];

const states: readonly [string, Partial<CoverRailProps>][] = [
  ["shape: flat", {}],
  ["shape: curved, bend: 4", { shape: "curved", bend: 4 }],
  ["shape: curved, bend: -4", { shape: "curved", bend: -4 }],
  ["reflection: 0.6", { reflection: 0.6 }],
  ["captions: all", { captions: "all" }],
  ["the first card, autoplay on", { defaultIndex: 0, autoplay: true, interval: 60 }],
];

/** The rail straight and bent both ways, with its other looks, each at rest. */
export function CoverRailStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <CoverRail items={photos} label={name} cardWidth={148} defaultIndex={2} {...props} />
        </section>
      ))}
    </div>
  );
}
