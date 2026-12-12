import reference from "kolamui/reference.json" with { type: "json" };
import type { ReactNode } from "react";
import { readInitOutputs } from "@/lib/generated-data";
import { initRun } from "@/lib/init-run";
import { type InitPrompt, InitReplayDemo } from "./init-replay-demo";

/** The rail's name for each of init's questions. */
const stepNames: Readonly<Record<string, string>> = {
  primitives: "Primitives",
  theme: "Theme",
  look: "Look",
  icons: "Icons",
  layout: "Layout",
  ai: "AI tools",
};

/** The questions `kolam init` asks, with the same options and defaults, read from the CLI. */
export function initPrompts(): InitPrompt[] {
  return reference.initPrompts.map((step) => ({
    key: step.key,
    step: stepNames[step.key] ?? step.key,
    message: step.message,
    options: step.options,
    initial: Array.isArray(step.initial) ? step.initial : [step.initial],
    multiple: step.kind === "multiselect",
  }));
}

/** The replay of `kolam init` on the CLI docs, with the Flags card and notes above the terminal. */
export async function InitReplay({ children }: { children?: ReactNode }) {
  const run = initRun(await readInitOutputs());
  return (
    <InitReplayDemo {...run} prompts={initPrompts()}>
      {children}
    </InitReplayDemo>
  );
}

/** One row of the Flags card: the flag and what it does. */
export function InitFlag({ flag, children }: { flag: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-0.5 border-border border-t px-4 py-2.5 text-sm">
      <code className="font-mono text-accent-text">{flag}</code>
      <span className="text-muted-foreground">{children}</span>
    </li>
  );
}

/** The Flags card above the replay's terminal: one column, two from 640 px, three from 1280 px. */
export function InitFlags({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="kolam-init-flags" className="rounded-card border border-border">
      <h2 id="kolam-init-flags" className="px-4 py-2.5 font-semibold text-foreground text-sm">
        Flags
      </h2>
      <ul className="grid sm:grid-cols-2 xl:grid-cols-3">{children}</ul>
    </section>
  );
}
