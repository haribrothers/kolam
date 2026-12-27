import type { ReactNode } from "react";
import { NavPill } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const pages = ["Stays", "Journeys", "Kitchen", "Journal"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
}));

/** The nav pill in its three styles, surfaces and sizes, and folded into a button. */
export function NavPillStates() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {(["pill", "fill", "gooey"] as const).map((style) => (
        <Panel key={style} label={style}>
          <NavPill label={`Main, ${style}`} style={style} links={pages} current="#journeys" />
        </Panel>
      ))}
      {(["solid", "plain"] as const).map((surface) => (
        <Panel key={surface} label={`surface: ${surface}`}>
          <NavPill label={`Main, ${surface}`} surface={surface} links={pages} />
        </Panel>
      ))}
      {(["sm", "lg"] as const).map((size) => (
        <Panel key={size} label={`size: ${size}`}>
          <NavPill label={`Main, ${size}`} size={size} links={pages} />
        </Panel>
      ))}
      <Panel label="folded, where it doesn't fit">
        <div className="w-48">
          <NavPill label="Main, folded" links={pages} />
        </div>
      </Panel>
    </div>
  );
}
