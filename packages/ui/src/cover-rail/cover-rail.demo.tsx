import { CoverRail } from ".";

const records = [
  {
    src: "/samples/images/fern.webp",
    alt: "A fern unfurling in a forest",
    caption: "Green Room, Tara Bose",
  },
  {
    src: "/samples/images/tram.webp",
    alt: "A tram on a hill street",
    caption: "Last Tram Home, Neel & Co.",
  },
  {
    src: "/samples/images/aurora.webp",
    alt: "A cabin under the aurora",
    caption: "Slow Monsoon, Devika Rao",
  },
  {
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
    caption: "Poolside, Blue Verandah",
  },
  {
    src: "/samples/images/mountains.webp",
    alt: "Mountains at dawn",
    caption: "First Light, Ira Sen Trio",
  },
];

export function CoverRailDemo() {
  return <CoverRail items={records} label="New records" defaultIndex={2} openOnClick />;
}
