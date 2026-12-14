import type { CSSProperties, ReactNode } from "react";
import { BarList } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const sources = [
  { name: "Organic search", value: 48 },
  { name: "Direct", value: 27 },
  { name: "Referral", value: 16 },
  { name: "Social", value: 9 },
  { name: "Email", value: 6 },
  { name: "Print", value: 2 },
];

export function BarListStates() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <Panel label="Series colours, six rows">
        <BarList aria-label="Traffic sources" data={sources} formatValue={(v) => `${v}%`} />
      </Panel>
      <Panel label="One colour">
        <BarList
          aria-label="Top pages"
          colors="single"
          data={[
            { name: "/pricing", value: 1240 },
            { name: "/docs", value: 860 },
            { name: "/blog", value: 310 },
          ]}
        />
      </Panel>
      <Panel label="Solid fill style">
        <div style={{ "--chart-fill-style": "solid" } as CSSProperties}>
          <BarList aria-label="Traffic sources" data={sources.slice(0, 3)} />
        </div>
      </Panel>
    </div>
  );
}
