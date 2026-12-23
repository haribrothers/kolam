import { hasPhaseShipped, type Phase, type PhaseContext } from "@internal/config/flags";
import { exitCodes } from "@kolamui/registry";
import { iconLibrary, itemKind, kolamJson, motionScheme, primitives } from "@kolamui/schema";
import type { SiteEnvironment } from "./release.ts";

// The CLI reference page is built from the CLI's own command definitions (`kolamui/reference.json`,
// written by the CLI build), so a command or flag can't be missing from it. The tables below only
// add what the definitions can't say: where each command is listed, value types and defaults the
// CLI works out at run time, and what a build leaves out. A command without a section fails the
// build, and so does a note for a command or flag that no longer exists.

export interface OptionDefinition {
  flags: string;
  long: string;
  short?: string;
  value?: string;
  description: string;
  defaultValue?: unknown;
  choices?: string[];
  negate: boolean;
  mandatory: boolean;
}

export interface CommandDefinition {
  name: string;
  usage: string;
  description: string;
  arguments: { name: string; description: string; required: boolean; variadic: boolean }[];
  options: OptionDefinition[];
  group: boolean;
}

/** The part of `kolamui/reference.json` this page reads. */
export interface CliDefinitions {
  version: string;
  globalOptions: OptionDefinition[];
  commands: CommandDefinition[];
  /** The questions `kolam init` asks; the AI tools step gives `--ai` its default. */
  initPrompts?: { key: string; initial?: unknown }[];
}

export interface FlagRow {
  flag: string;
  type: string;
  default: string;
  description: string;
}

export interface CommandEntry {
  name: string;
  /** The heading id, such as `kolam-add`. */
  id: string;
  usage: string;
  description: string;
  flags: FlagRow[];
}

export interface CommandSection {
  title: string;
  commands: CommandEntry[];
}

export interface EnvironmentRow {
  name: string;
  description: string;
}

export interface ExitCodeRow {
  code: number;
  meaning: string;
  errors: string[];
}

export interface CliReferenceModel {
  version: string;
  sections: CommandSection[];
  globalFlags: FlagRow[];
  exitCodes: ExitCodeRow[];
  environment: EnvironmentRow[];
}

/** Where each command is listed, in page order. */
export const commandSections: readonly { title: string; commands: readonly string[] }[] = [
  { title: "Set up", commands: ["init", "doctor"] },
  {
    title: "Items",
    commands: ["add", "update", "diff", "remove", "restore", "list", "search", "motion new"],
  },
  {
    title: "Themes and migration",
    commands: ["theme add", "theme list", "theme set", "migrate primitives", "migrate from-shadcn"],
  },
  {
    title: "Icons and illustrations",
    commands: ["icons use", "icons check", "icons add-pack", "illustrations add-pack"],
  },
  { title: "Registry authors", commands: ["registry init", "dev", "docs", "check", "build"] },
  { title: "AI and privacy", commands: ["mcp", "telemetry"] },
];

/** Commands and flags left out until the phase that ships them. */
export const heldBack: Readonly<Record<string, Phase>> = {
  "init --template": 4,
  "init --framework": 4,
  "init --motion": 3,
  publish: 6,
  "registry create": 6,
  yank: 6,
  login: 6,
  logout: 6,
  whoami: 6,
  pull: 7,
};

/** Flags for alpha testing only: listed on staging builds, never on the production site. */
export const alphaOnlyFlags: readonly string[] = ["--registry"];

const quoted = (values: readonly string[]) => values.map((value) => `"${value}"`).join(" | ");
const enumOf = (schema: unknown) =>
  (schema as { unwrap(): { options: string[] } }).unwrap().options as string[];

/** Value types and defaults the CLI decides at run time, by `command --flag`. */
export const flagNotes: Readonly<Record<string, { type?: string; default?: string }>> = {
  "--cwd": { default: "." },
  "init --primitives": { type: quoted(primitives.options), default: '"base-ui"' },
  "init --theme": { type: "built-in theme id", default: '"kolam"' },
  "init --icons": {
    type: quoted(iconLibrary.options.filter((id) => id !== "custom")),
    default: '"lucide"',
  },
  "init --layout": { type: quoted(enumOf(kolamJson.shape.style)), default: '"flat"' },
  "init --density": { type: quoted(enumOf(kolamJson.shape.density)), default: '"default"' },
  "init --radius": { type: quoted(enumOf(kolamJson.shape.radius)), default: '"md"' },
  "init --motion": { type: quoted(motionScheme.options), default: '"standard"' },
  "init --ai": { type: "comma-separated ids" },
  "init --template": { type: "template name" },
  "init --framework": { type: quoted(["next", "vite"]), default: '"next"' },
  "add --ai": { type: "comma-separated ids", default: "ai.tools" },
  "search --kind": { type: quoted(itemKind.options) },
  "search --limit": { type: "number", default: "20" },
  "migrate primitives --to": { type: quoted([...primitives.options].reverse()) },
  "migrate from-shadcn --replace": { type: "comma-separated names" },
  "migrate from-shadcn --keep": { type: "comma-separated names" },
  "theme add --scoped": {},
  "icons add-pack --name": { type: "kebab-case name" },
  "illustrations add-pack --name": { type: "kebab-case name" },
  "icons add-pack --fallback": {
    type: quoted(iconLibrary.options.filter((id) => id !== "custom")),
    default: '"lucide"',
  },
  "registry init --namespace": { type: "@scope", default: "@<folder>" },
  "dev --port": { type: "number", default: "4400" },
  "build --out": { type: "folder", default: "public/r" },
};

/**
 * Environment variables the CLI reads. Alpha ones are left out of production builds; credentials
 * are listed from the phase that adds sign-in, since the CLI doesn't read them before.
 */
export const environmentRows: readonly (EnvironmentRow & {
  alphaOnly?: boolean;
  phase?: Phase;
})[] = [
  {
    name: "KOLAM_LICENCE_KEY",
    description: "Licence key for CI; same as kolam login --key.",
    phase: 6,
  },
  {
    name: "KOLAM_TOKEN",
    description: "Access token for CI. Used before KOLAM_LICENCE_KEY when both are set.",
    phase: 6,
  },
  {
    name: "GITHUB_TOKEN",
    description: "Raises GitHub's rate limit when you install from github: sources.",
  },
  {
    name: "CI",
    description:
      "When set, the CLI never asks: prompts take their defaults and conflicts follow --yes rules.",
  },
  { name: "NO_COLOR", description: "Turns colours off." },
  { name: "DO_NOT_TRACK", description: "Set to 1 to turn telemetry off for this shell." },
  { name: "KOLAM_TELEMETRY", description: "Set to 0 to turn telemetry off for this shell." },
  {
    name: "KOLAM_REGISTRY_URL",
    description: "Another Kolam registry for alpha testing, such as staging.",
    alphaOnly: true,
  },
  {
    name: "KOLAM_REGISTRY_TOKEN",
    description: "The token for that registry, sent as a bearer token.",
    alphaOnly: true,
  },
];

const exitMeanings: Readonly<Record<number, string>> = {
  0: "Done. Warnings are allowed.",
  1: "Error. Nothing was written for the failed step.",
  2: "Merge conflicts were left without a choice.",
  3: "Not signed in, or not allowed to use the item.",
};

/** The heading id of a command: `kolam add` → `kolam-add`. */
export const commandId = (name: string) => `kolam-${name.replace(/\s+/g, "-")}`;

function flagRow(
  option: OptionDefinition,
  key: string,
  defaults: Readonly<Record<string, string>> = {},
): FlagRow {
  const note = { default: defaults[key], ...flagNotes[key] };
  const isSwitch = option.value === undefined;
  const type =
    note.type ??
    (option.choices ? quoted(option.choices) : isSwitch ? "boolean" : option.value ? "string" : "");
  const fallback = option.mandatory ? "required" : isSwitch && !option.negate ? "false" : "—";
  const shown = option.defaultValue !== undefined ? JSON.stringify(option.defaultValue) : undefined;
  return {
    flag: option.flags,
    type,
    default: note.default ?? shown ?? fallback,
    description: option.description,
  };
}

export interface ReferenceContext {
  environment: SiteEnvironment;
  phaseContext?: PhaseContext;
}

const shipped = (key: string, context: ReferenceContext) => {
  const phase = heldBack[key];
  return phase === undefined || hasPhaseShipped(phase, context.phaseContext);
};

/**
 * Builds the page from the CLI's definitions. Throws when a command has no section, or when a
 * note names a command or flag the CLI doesn't have, so the build fails instead of drifting.
 */
export function cliReferenceModel(
  definitions: CliDefinitions,
  context: ReferenceContext,
): CliReferenceModel {
  const runnable = definitions.commands.filter((command) => !command.group);
  const placed = new Set(commandSections.flatMap((section) => section.commands));
  const unplaced = runnable.filter((command) => !placed.has(command.name));
  if (unplaced.length > 0) {
    throw new Error(
      `The CLI reference page has no section for ${unplaced.map((c) => `kolam ${c.name}`).join(", ")}. Add it to commandSections.`,
    );
  }
  const known = new Set<string>(definitions.globalOptions.map((option) => option.long));
  for (const command of runnable) {
    known.add(command.name);
    for (const option of command.options) known.add(`${command.name} ${option.long}`);
  }
  for (const key of Object.keys(flagNotes)) {
    if (!known.has(key)) throw new Error(`The CLI has no ${key}; remove its note.`);
  }
  for (const name of placed) {
    if (!known.has(name)) throw new Error(`The CLI has no command kolam ${name}.`);
  }

  // What init preselects in its AI tools step is the default of `--ai`.
  const aiTools = definitions.initPrompts?.find((step) => step.key === "ai")?.initial;
  const defaults: Record<string, string> = Array.isArray(aiTools)
    ? { "init --ai": `"${aiTools.join(",")}"` }
    : {};

  const byName = new Map(runnable.map((command) => [command.name, command]));
  const sections: CommandSection[] = commandSections.map((section) => ({
    title: section.title,
    commands: section.commands
      .map((name) => byName.get(name) as CommandDefinition)
      .filter((command) => shipped(command.name, context))
      .map((command) => ({
        name: `kolam ${command.name}`,
        id: commandId(command.name),
        usage: command.usage,
        description: command.description,
        flags: command.options
          .filter((option) => shipped(`${command.name} ${option.long}`, context))
          .map((option) => flagRow(option, `${command.name} ${option.long}`, defaults)),
      })),
  }));

  const production = context.environment === "production";
  const globalFlags = definitions.globalOptions
    .filter((option) => !(production && alphaOnlyFlags.includes(option.long)))
    .map((option) => flagRow(option, option.long));

  const codes = Object.entries(exitCodes) as [string, number][];
  const exitCodeRows: ExitCodeRow[] = [0, 1, 2, 3].map((code) => ({
    code,
    meaning: exitMeanings[code] as string,
    errors: codes.filter(([, exit]) => exit === code).map(([name]) => name),
  }));

  return {
    version: definitions.version,
    sections,
    globalFlags,
    exitCodes: exitCodeRows,
    environment: environmentRows
      .filter((row) => !(production && row.alphaOnly))
      .filter((row) => row.phase === undefined || hasPhaseShipped(row.phase, context.phaseContext))
      .map(({ name, description }) => ({ name, description })),
  };
}
