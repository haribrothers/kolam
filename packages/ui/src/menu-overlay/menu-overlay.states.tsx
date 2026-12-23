import type { ReactNode } from "react";
import { MenuOverlay } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const links = ["Stays", "Journeys", "Kitchen"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
  links: [
    { label: `All ${label.toLowerCase()}`, href: `#${label.toLowerCase()}-all` },
    { label: "What's new", href: `#${label.toLowerCase()}-new` },
  ],
}));

/** The header of each menu style. Each opens over the whole page. */
export function MenuOverlayStates() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {(["list", "bubbles", "cards"] as const).map((style) => (
        <Panel key={style} label={style}>
          <MenuOverlay
            label={`Main, ${style}`}
            style={style}
            links={links}
            logo={<strong className="font-semibold">Neem House</strong>}
          />
        </Panel>
      ))}
      <Panel label="without a logo">
        <MenuOverlay label="Main, plain" links={links} side="start" numbers={false} />
      </Panel>
    </div>
  );
}
