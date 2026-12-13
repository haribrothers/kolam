import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { fontPairings, pairingFonts, tokens } from "@kolamui/tokens";
import reference from "kolamui/reference.json" with { type: "json" };
import type { ReactNode } from "react";
import { readInitOutputs } from "@/lib/generated-data";
import { initRun } from "@/lib/init-run";
import { type InitPrompt, InitReplayDemo, type InitReplayDemoProps } from "./init-replay-demo";

/** The rail's name for each of init's questions. */
const stepNames: Readonly<Record<string, string>> = {
  primitives: "Primitives",
  theme: "Theme",
  look: "Look",
  font: "Fonts",
  icons: "Icons",
  layout: "Layout",
  ai: "AI tools",
};

/** The flag that answers each question, shown under its name on the rail. */
const stepFlags: Readonly<Record<string, string>> = {
  primitives: "--primitives radix",
  theme: "--theme <name>",
  look: "--look glass",
  font: "--font fraunces/inter/jetbrains-mono",
  layout: "--layout inset",
  ai: "--no-ai",
};

/** The questions `kolam init` asks, with the same options and defaults, read from the CLI. */
export function initPrompts(): InitPrompt[] {
  return reference.initPrompts.map((step) => ({
    key: step.key,
    step: stepNames[step.key] ?? step.key,
    ...(stepFlags[step.key] ? { flag: stepFlags[step.key] } : {}),
    message: step.message,
    options: step.options,
    initial: Array.isArray(step.initial) ? step.initial : [step.initial],
    multiple: step.kind === "multiselect",
  }));
}

/** The replay of `kolam init` on the CLI docs: the step rail, the terminal and what it writes. */
export async function InitReplay() {
  const run = initRun(await readInitOutputs());
  return <InitReplayDemo {...run} prompts={initPrompts()} {...fontAnswers()} />;
}

/**
 * What the Fonts answer writes: each pairing's fonts by role, and each built-in theme's seed, which
 * becomes kolam.json's themeSeed with those fonts when they differ from the theme's own.
 */
export function fontAnswers(): Pick<InitReplayDemoProps, "pairingFonts" | "themeSeeds"> {
  return {
    pairingFonts: Object.fromEntries(fontPairings.map((p) => [p.id, pairingFonts(p)])),
    themeSeeds: Object.fromEntries(tokens.themes.builtIn.map((theme) => [theme.id, theme.seed])),
  };
}

/** One row of the All flags table: the flag, what it skips and a command that uses it. */
export function InitFlag({
  flag,
  example,
  children,
}: {
  flag: string;
  example: string;
  children: ReactNode;
}) {
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <code className="font-mono text-[0.8125rem] text-accent-text">{flag}</code>
      </TableCell>
      <TableCell className="min-w-48 py-2 text-muted-foreground">{children}</TableCell>
      <TableCell className="whitespace-nowrap">
        <code className="font-mono text-[0.8125rem]">{example}</code>
      </TableCell>
    </TableRow>
  );
}

/** The All flags table at the end of the init page; it scrolls sideways on a narrow screen. */
export function InitFlags({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="kolam-init-flags" className="not-prose my-6 flex flex-col gap-3">
      <h2 id="kolam-init-flags" className="font-semibold text-foreground text-lg">
        All flags
      </h2>
      <div className="overflow-hidden rounded-card border border-border">
        <Table aria-labelledby="kolam-init-flags">
          <TableHeader>
            <TableRow>
              <TableHead>Flag</TableHead>
              <TableHead>What it skips</TableHead>
              <TableHead>Example</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      </div>
    </section>
  );
}
