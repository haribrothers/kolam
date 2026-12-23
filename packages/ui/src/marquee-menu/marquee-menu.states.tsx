import { MarqueeMenu } from ".";

const rows = ["Stays", "Journeys", "Kitchen"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
}));

/** The marquee menu with lines, and centred without them. */
export function MarqueeMenuStates() {
  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <MarqueeMenu label="Main, with lines" items={rows} current="#journeys" />
      <MarqueeMenu label="Main, centred" items={rows} align="centre" dividers={false} />
    </div>
  );
}
