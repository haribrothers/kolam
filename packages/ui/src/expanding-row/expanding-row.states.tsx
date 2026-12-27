import { ExpandingRow, type ExpandingRowProps } from ".";

const houses = [
  { src: "/samples/images/aurora.webp", alt: "A cabin under the aurora", title: "Pine cabin" },
  { src: "/samples/images/building.webp", alt: "A curved building", title: "Pool house" },
  { src: "/samples/images/room.webp", alt: "A living room", title: "Teak house" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", title: "Cliff cottage" },
].map((house) => ({ ...house, text: "From ₹3,600 a night.", href: "#stay", action: "See more" }));

const states: readonly [string, Partial<ExpandingRowProps>][] = [
  ["the first panel open", {}],
  ["the third panel open, greyscale", { defaultOpen: 2, greyscale: true }],
  ["orientation: vertical", { orientation: "vertical", className: "h-96" }],
  ["labels: off, expandTo: 70", { labels: false, expandTo: 70 }],
];

/** The row with different panels open, stacked, without labels and without colour. */
export function ExpandingRowStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <ExpandingRow items={houses} label={name} {...props} />
        </section>
      ))}
    </div>
  );
}
