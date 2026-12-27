import { StickyReveal } from ".";

const steps = [
  {
    title: "Pick a house",
    text: "Forty of them, all lived in, from the coast to the high passes.",
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
  },
  {
    title: "Meet the people",
    text: "The family who looks after it writes back the same day.",
    src: "/samples/images/portrait.webp",
    alt: "A woman at a cafe table",
  },
  {
    title: "Turn up",
    text: "Someone is at the gate, and the kettle is already on.",
    src: "/samples/images/room.webp",
    alt: "A living room with a sofa",
  },
];

export function StickyRevealDemo() {
  return <StickyReveal steps={steps} className="max-w-4xl" />;
}
