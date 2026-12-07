import type { ContrastWarning, VariablePlan } from "./css";

export interface ReportInput {
  backup: string;
  css: string;
  replaced: { file: string; kolam: string; version: string; path: string }[];
  kept: { file: string; kolam: string; reason: string }[];
  unmatched: string[];
  foreign: string[];
  variables: VariablePlan;
  themes: string[];
  contrast: ContrastWarning[];
  missing: { file: string; name: string; kolam: string }[];
  warnings: string[];
  removable: string[];
  blocks: string[];
  usesNextThemes: boolean;
  check: string;
}

const code = (text: string) => `\`${text}\``;
const list = (lines: string[], empty: string) =>
  lines.length > 0 ? lines.map((line) => `- ${line}`) : [empty];

/** `kolam-migration.md`: what the move to Kolam changed, what it left alone, and what to do next. */
export function migrationReport(input: ReportInput): string {
  const timestamp = input.backup.replace(/\/$/, "").split("/").pop() ?? input.backup;
  const lines = [
    "# Migration from shadcn/ui",
    "",
    `Backup: ${code(input.backup)}. Undo everything with ${code(`kolam restore ${timestamp}`)}.`,
    "",
    "## Replaced",
    "",
    "These files are now Kolam items, listed in `kolam.lock`; `kolam diff` and `kolam update` manage them.",
    "",
    ...list(
      input.replaced.map((r) =>
        r.path === r.file
          ? `${code(r.file)} → ${code(r.kolam)} ${r.version}`
          : `${code(r.file)} → ${code(r.kolam)} ${r.version}, now ${code(r.path)}`,
      ),
      "Nothing was replaced.",
    ),
    "",
    "## Kept",
    "",
    "Your own code, unmanaged: not in `kolam.lock`, so `kolam diff` ignores it.",
    "",
    ...list(
      input.kept.map((k) => `${code(k.file)} (Kolam has ${code(k.kolam)}; ${k.reason})`),
      "Nothing was kept.",
    ),
    "",
    "## No Kolam match",
    "",
    ...list(input.unmatched.map(code), "Every shadcn/ui component has a Kolam match."),
    "",
    "## Not from shadcn/ui — left as is",
    "",
    ...list(input.foreign.map(code), "None."),
    "",
    "## CSS variables",
    "",
    `In ${code(input.css)}, the ${code("kolam:theme local:shadcn")} block holds your colours in OKLCH. The old theme is still there inside comments marked ${code("kolam:migrate remove")}.`,
    "",
    "| shadcn/ui | Kolam |",
    "|---|---|",
    ...input.variables.mapped.map((v) => `| ${code(v.from)} | ${code(v.to)} |`),
    "",
    "Kept as they were (Kolam has no token for them):",
    "",
    ...list(input.variables.kept.map(code), "None."),
    ...(input.themes.length > 0
      ? [
          "",
          `Other themes, now ${code('[data-theme="<name>"]')} blocks: ${input.themes.map(code).join(", ")}. ${code("kolam.json")} points at the default one, ${code("local:shadcn")}.`,
        ]
      : []),
    "",
    "## Warnings",
    "",
    ...list(
      [
        ...input.contrast.map(
          (c) =>
            `${code(`--${c.token}`)} on ${code(`--${c.ground}`)} is ${c.ratio}:1 in ${c.mode} mode, below 4.5:1.`,
        ),
        ...input.missing.map(
          (m) =>
            `${code(m.file)} imports ${code(m.name)}, which Kolam's ${code(m.kolam)} doesn't export.`,
        ),
        ...input.warnings,
      ],
      "None.",
    ),
    "",
    "## npm packages you can remove",
    "",
    "Only replaced components used these, and no file imports them now. They were not removed.",
    "",
    ...list(input.removable.map(code), "None."),
    ...(input.blocks.length > 0
      ? [
          "",
          "## Blocks",
          "",
          "Blocks aren't converted yet. These files stay as they are:",
          "",
          ...list(input.blocks.map(code), ""),
        ]
      : []),
    "",
    "## Next steps",
    "",
    `1. Run ${input.check} and fix anything the warnings above point at.`,
    `2. Run ${code("kolam doctor")} to check the setup.`,
    `3. In shadcn/ui, ${code("--accent")} is the hover fill; in Kolam that is ${code("--hover")}, and ${code("--accent")} is the brand colour. Kept files that use ${code("bg-accent")} for hover should use ${code("bg-hover")}.`,
    ...(input.usesNextThemes
      ? [
          `4. next-themes now sets ${code("data-mode")} on ${code("<html>")}, which Kolam's dark mode reads. You can switch to Kolam's ${code("ThemeProvider")} from ${code("theme-provider")} instead.`,
        ]
      : []),
    `${input.usesNextThemes ? 5 : 4}. Once the app looks right, delete the ${code("kolam:migrate remove")} comments in ${code(input.css)}.`,
    "",
  ];
  return lines.join("\n");
}
