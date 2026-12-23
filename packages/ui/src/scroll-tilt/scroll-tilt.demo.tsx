import { ScrollTilt } from ".";

const rows = [
  ["Pine cabin", "3 nights", "₹12,600"],
  ["Teak house", "2 nights", "₹9,400"],
  ["Cliff cottage", "5 nights", "₹18,000"],
];

export function ScrollTiltDemo() {
  return (
    <ScrollTilt className="mx-auto max-w-2xl">
      <div className="flex flex-col p-6">
        <p className="m-0 mb-4 font-semibold text-foreground text-lg">This week</p>
        {rows.map(([house, nights, total]) => (
          <div key={house} className="flex justify-between border-border border-t py-3 text-sm">
            <span className="text-foreground">{house}</span>
            <span className="text-muted-foreground">{nights}</span>
            <span className="text-foreground tabular-nums">{total}</span>
          </div>
        ))}
      </div>
    </ScrollTilt>
  );
}
