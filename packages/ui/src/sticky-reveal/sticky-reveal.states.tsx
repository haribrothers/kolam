import { StickyReveal, type StickyRevealProps } from ".";

const steps = [
  {
    title: "Pick a house",
    text: "Forty of them, all lived in.",
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
  },
  {
    title: "Turn up",
    text: "The kettle is already on.",
    src: "/samples/images/room.webp",
    alt: "A living room with a sofa",
  },
];
const states: readonly [string, Partial<StickyRevealProps>][] = [
  ["side: end", {}],
  ["side: start, aspect: square, numbers", { side: "start", aspect: "square", numbers: true }],
];

/** The picture on either side, each in a box with its own scrolling. */
export function StickyRevealStates() {
  return (
    <div className="grid w-full max-w-5xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <section
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard.
            tabIndex={0}
            aria-label={name}
            className="h-80 overflow-y-auto rounded-surface border border-border px-5 outline-none focus-visible:shadow-focus-ring"
          >
            <StickyReveal steps={steps} {...props} />
          </section>
        </div>
      ))}
    </div>
  );
}
