import { MarqueeWall, type MarqueeWallProps } from ".";

const photos = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
];

const states: readonly [string, Partial<MarqueeWallProps>][] = [
  ["mode: drift", {}],
  ["mode: fly", { mode: "fly" }],
  ["columns: 3, tilt: 40, roll: -30", { columns: 3, tilt: 40, turn: 0, roll: -30 }],
  ["greyscale, edgeFade: 1", { greyscale: true, edgeFade: 1 }],
];

/** The wall in both modes, leaning more, and without colour, each standing still. */
export function MarqueeWallStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-5xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <MarqueeWall items={photos} label={name} className="h-72" {...props} />
        </section>
      ))}
    </div>
  );
}
