import type { ReactNode } from "react";
import { PulliReveal, type PulliRevealProps } from ".";

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="480" height="320" fill="white"/><circle cx="350" cy="90" r="46" fill="gray"/><path d="M0 230Q120 120 240 220T480 190V320H0Z" fill="dimgray"/><path d="M0 280Q160 200 300 270T480 260V320H0Z" fill="black"/></svg>',
)}`;

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex w-64 flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const each: [string, Partial<PulliRevealProps>][] = [
  ["pulli", {}],
  ["pulli, four inks", { mode: "four-ink" }],
  ["stipple", { effect: "stipple" }],
  ["pixel", { effect: "pixel" }],
  ["blur", { effect: "blur" }],
  ["stages", { effect: "stages" }],
];

/** What hides the image in each effect, before the pointer comes. */
export function PulliRevealStates() {
  return (
    <div className="flex max-w-4xl flex-wrap gap-8">
      {each.map(([label, props]) => (
        <Panel key={label} label={label}>
          <PulliReveal
            {...props}
            src={picture}
            alt="Hills under a low sun"
            label={`Image reveal, ${label}`}
            className="aspect-3/2"
          />
        </Panel>
      ))}
    </div>
  );
}
