import { ExpandingRow } from ".";

const houses = [
  {
    src: "/samples/images/aurora.webp",
    alt: "A cabin under the aurora",
    title: "Pine cabin",
    text: "Two rooms and a stove, an hour past the last road.",
    href: "#pine-cabin",
    action: "See the cabin",
  },
  {
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
    title: "Pool house",
    text: "Long curves, deep shade and water on three sides.",
    href: "#pool-house",
    action: "See the house",
  },
  {
    src: "/samples/images/room.webp",
    alt: "A living room with a sofa",
    title: "Teak house",
    text: "A garden room that opens to the rain.",
    href: "#teak-house",
    action: "See the rooms",
  },
  {
    src: "/samples/images/cliffs.webp",
    alt: "A walker on sea cliffs",
    title: "Cliff cottage",
    text: "The path to the beach starts at the door.",
    href: "#cliff-cottage",
    action: "See the cottage",
  },
];

export function ExpandingRowDemo() {
  return <ExpandingRow items={houses} label="Places to stay" className="max-w-4xl" />;
}
