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

const logos = ["[LOGO 1]", "[LOGO 2]", "[LOGO 3]", "[LOGO 4]", "[LOGO 5]", "[LOGO 6]"];

function Logo({ children }: { children: string }) {
  return (
    <span className="rounded-control border border-border bg-surface px-4 py-2 font-mono text-muted-foreground text-sm">
      {children}
    </span>
  );
}

/** The Marquee's still frame, its focus ring and the reverse direction. */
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
    </div>
  );
}
