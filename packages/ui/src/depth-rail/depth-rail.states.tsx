import { DepthRail, type DepthRailProps } from ".";

const photos = [
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora" },
  { src: "/samples/images/building.webp", alt: "A curved building by a pool" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach" },
];

const states: readonly [string, Partial<DepthRailProps>][] = [
  ["the defaults", {}],
  ["turnSide: start, turn: 40", { turnSide: "start", turn: 40 }],
  ["turn: 0, spread: 0, rise: 50", { turn: 0, spread: 0, rise: 50, blur: 0 }],
  ["tint: accent, falloff: 0.4", { tint: "accent", falloff: 0.4 }],
  ["loop: off, on the first card", { loop: false }],
  ["autoplay on", { autoplay: true, interval: 60 }],
];

/** The rail turned each way and straight back, tinted, with ends and playing, each at rest. */
export function DepthRailStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <DepthRail items={photos} label={name} cardWidth={168} {...props} />
        </section>
      ))}
    </div>
  );
}
