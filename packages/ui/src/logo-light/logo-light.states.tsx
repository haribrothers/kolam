import type { ReactNode } from "react";
import { LogoLight, type LogoLightProps } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex w-64 flex-col gap-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const each: NonNullable<LogoLightProps["style"]>[] = [
  "trace",
  "glow",
  "spark",
  "liquid",
  "jelly",
  "blur",
];

/** The finished logo in each style, before the pointer comes. */
export function LogoLightStates() {
  return (
    <div className="flex max-w-4xl flex-wrap gap-10">
      {each.map((style) => (
        <Panel key={style} label={style}>
          <LogoLight style={style} text="Banyan" intro={false} className="text-5xl" />
        </Panel>
      ))}
    </div>
  );
}
