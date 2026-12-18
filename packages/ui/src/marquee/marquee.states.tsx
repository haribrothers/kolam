import type { ReactNode } from "react";
import { Marquee } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const logos = ["Saffron Cafe", "Monsoon", "Banyan", "Peacock Pay", "Lotus Studio", "Indigo Labs"];

function Logo({ children }: { children: string }) {
  return <span className="font-semibold text-lg text-muted-foreground">{children}</span>;
}

/** The Marquee's still frame, its focus ring, the reverse direction and its soft ends. */
export function MarqueeStates() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Panel label="still frame">
        <Marquee label="Logos">
          {logos.map((logo) => (
            <Logo key={logo}>{logo}</Logo>
          ))}
        </Marquee>
      </Panel>
      <Panel label="focus (paused)">
        <Marquee label="Logos, focused" data-state-focus="">
          {logos.slice(0, 4).map((logo) => (
            <Logo key={logo}>{logo}</Logo>
          ))}
        </Marquee>
      </Panel>
      <Panel label="reverse, fast">
        <Marquee label="Logos, reversed" reverse speed="fast">
          {logos.slice(2).map((logo) => (
            <Logo key={logo}>{logo}</Logo>
          ))}
        </Marquee>
      </Panel>
      {(["fade", "blur", "glass"] as const).map((edges) => (
        <Panel key={edges} label={`edges: ${edges}`}>
          <Marquee label={`Logos, ${edges}`} edges={edges} className="py-2">
            {logos.map((logo) => (
              <Logo key={logo}>{logo}</Logo>
            ))}
          </Marquee>
        </Panel>
      ))}
    </div>
  );
}
