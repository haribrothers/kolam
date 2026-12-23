import { MarqueeMenu } from ".";

const rows = [
  { label: "Stays", href: "#stays" },
  { label: "Journeys", href: "#journeys" },
  { label: "Kitchen", href: "#kitchen" },
  { label: "Journal", href: "#journal" },
];

export function MarqueeMenuDemo() {
  return <MarqueeMenu items={rows} />;
}
