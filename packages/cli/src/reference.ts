import {
  checkMotionPreset,
  motionPresetFiles,
  noReducedForm,
  passToThemeProvider,
} from "@kolamui/registry";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { Argument, Command, Option } from "commander";
import { type McpQuickest, mcpQuickest, skillInstall } from "./ai-tools/quickest";
import { type McpSetup, mcpCommand, mcpSetups } from "./ai-tools/skill";
import { aiTools } from "./ai-tools/tools";
import {
  type StarterAnswers,
  type StarterKind,
  starterFiles,
  starterManifest,
  starterSteps,
} from "./author/starter";
import { initPromptSteps } from "./commands/init";
import { createKolamServer } from "./mcp/server";
import { mergeViewSample } from "./merge-view/sample";
import { missingSlotWarning } from "./motion/effects";
import { durationWarning } from "./motion/presets";
import { createProgram } from "./program";
import type { Step } from "./prompts";

/** One flag of a command, as the CLI defines it. */
export interface OptionReference {
  /** As written in the definition, such as `-y, --yes` or `--kind <kind>`. */
  flags: string;
  long: string;
  short?: string;
  /** The value placeholder, such as `<kind>`; absent for a switch. */
  value?: string;
  description: string;
  defaultValue?: unknown;
  choices?: string[];
  /** A `--no-…` flag that turns something off. */
  negate: boolean;
  /** The command can't run without it. */
  mandatory: boolean;
}

export interface ArgumentReference {
  name: string;
  description: string;
  required: boolean;
  variadic: boolean;
}

export interface CommandReference {
  /** The full command after `kolam`, such as `theme add`. */
  name: string;
  usage: string;
  description: string;
  arguments: ArgumentReference[];
  options: OptionReference[];
  /** True for a group such as `theme` that only holds subcommands. */
  group: boolean;
}

export interface McpToolReference {
  name: string;
  title: string;
  description: string;
  /** Reads only; `--read-only` keeps it. */
  readOnly: boolean;
}

export interface AiToolReference {
  id: string;
  label: string;
  setup: McpSetup;
  quickest: McpQuickest;
}

/** Everything the docs site shows about the CLI, read from the CLI's own definitions. */
export interface CliReference {
  version: string;
  description: string;
  globalOptions: OptionReference[];
  commands: CommandReference[];
  mcpTools: McpToolReference[];
  mcpCommand: { command: string; args: string[] };
  aiTools: AiToolReference[];
  /** The questions `kolam init` asks, in order, with their options and defaults. */
  initPrompts: Step[];
  /** The merge view of a sample update with a conflict, as the terminal shows it. */
  mergeView: string;
  /** `kolam add skill` and where each tool gets the agent skill. */
  skill: { command: string; output: string; note: string };
  /** `kolam registry init`: its questions, the files each kind of project gets, its component. */
  starter: {
    steps: Step[];
    files: Record<StarterKind, string[]>;
    component: { path: string; content: string };
    /** That component's entry in the starter's kolam-registry.json. */
    manifestEntry: Record<string, unknown>;
  };
  /** `kolam motion new drop-in`: the two files it writes, and what `kolam check` says of a bad preset. */
  motionPreset: {
    command: string;
    name: string;
    /** The files by name (`drop-in.css`, `drop-in.ts`), as written. */
    files: { name: string; content: string }[];
    /** The lines `kolam check` prints for a preset with no reduced form and a raw duration. */
    check: { command: string; preset: string; errors: string[]; warnings: string[] };
  };
  /**
   * `kolam add ripple`: the line it prints, and what `kolam check` says when no component in the
   * project has the `data-slot` the effect looks for.
   */
  effect: {
    command: string;
    name: string;
    /** The files it writes, under the project's lib folder. */
    files: string[];
    /** "Pass ripple to ThemeProvider: <ThemeProvider effects={[ripple]}>." */
    next: string;
    check: { command: string; warnings: string[] };
  };
}

/** What `kolam add ripple` prints, and the warning for a project with no button. */
function effectReference(): CliReference["effect"] {
  const name = "ripple";
  return {
    command: `npx kolamui add ${name}`,
    name,
    files: [`lib/effects/${name}.ts`, `lib/effects/${name}.css`],
    next: passToThemeProvider(name),
    check: { command: "npx kolamui check", warnings: [missingSlotWarning(name, "button")] },
  };
}

/** The preset `kolam motion new drop-in` writes, and the check lines for one that breaks the rules. */
function motionPresetReference(): CliReference["motionPreset"] {
  const name = "drop-in";
  const files = motionPresetFiles(name);
  const bad = "slide-down";
  // The same preset under another name, with its reduced-motion block gone and a raw duration.
  const written = motionPresetFiles(bad).css.content;
  const css = written
    .slice(0, written.indexOf("/* Reduced motion"))
    .replace("var(--k-motion-duration, var(--duration-base))", "300ms");
  const report = checkMotionPreset({
    name: bad,
    css: { file: `lib/motion/${bad}.css`, content: css },
    module: { file: `lib/motion/${bad}.ts`, content: motionPresetFiles(bad).module.content },
  });
  return {
    command: `npx kolamui motion new ${name}`,
    name,
    files: [files.css, files.module],
    check: {
      command: "npx kolamui check",
      preset: bad,
      errors: report.errors.filter((line) => line === noReducedForm(bad)),
      warnings: report.durations.map(durationWarning),
    },
  };
}

/** What `kolam registry init --namespace @acme` creates for each kind of project. */
async function starterReference(version: string): Promise<CliReference["starter"]> {
  const kinds: StarterKind[] = ["components", "kit", "themes"];
  const files = {} as Record<StarterKind, string[]>;
  let component = { path: "", content: "" };
  let manifestEntry: Record<string, unknown> = {};
  for (const kind of kinds) {
    const answers: StarterAnswers = {
      namespace: "@acme",
      kind,
      primitives: "both",
      icons: "lucide",
      docs: true,
    };
    const written = await starterFiles(answers, version);
    files[kind] = Object.keys(written);
    const path = "registry/ui/data-card.tsx";
    if (kind === "components") {
      component = { path, content: written[path] ?? "" };
      manifestEntry =
        starterManifest(answers, version).items.find((item) => item.name === "data-card") ?? {};
    }
  }
  return { steps: starterSteps(), files, component, manifestEntry };
}

function optionReference(option: Option): OptionReference {
  const value = /[<[].*[>\]]/.exec(option.flags)?.[0];
  return {
    flags: option.flags,
    long: option.long ?? option.flags,
    ...(option.short ? { short: option.short } : {}),
    ...(value ? { value } : {}),
    description: option.description,
    // A `--no-…` flag's implied `true` default is how commander works, not a documented default.
    ...(option.defaultValue !== undefined && !option.negate
      ? { defaultValue: option.defaultValue }
      : {}),
    ...(option.argChoices ? { choices: [...option.argChoices] } : {}),
    negate: option.negate,
    mandatory: option.mandatory,
  };
}

function argumentReference(argument: Argument): ArgumentReference {
  return {
    name: argument.name(),
    description: argument.description,
    required: argument.required,
    variadic: argument.variadic,
  };
}

function commandReferences(command: Command, parents: string[]): CommandReference[] {
  const path = [...parents, command.name()];
  const own: CommandReference = {
    name: path.join(" "),
    usage: `kolam ${path.join(" ")} ${command.usage()}`.trim(),
    description: command.description(),
    arguments: command.registeredArguments.map(argumentReference),
    options: command.options.map(optionReference),
    group: command.commands.length > 0,
  };
  return [own, ...command.commands.flatMap((sub) => commandReferences(sub, path))];
}

/** The MCP tools `kolam mcp` offers, as an MCP client lists them. */
async function mcpTools(version: string): Promise<McpToolReference[]> {
  const server = createKolamServer({ cwd: process.cwd(), env: {}, version });
  const client = new Client({ name: "kolam-reference", version });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  try {
    const { tools } = await client.listTools();
    return tools.map((tool) => ({
      name: tool.name,
      title: tool.title ?? tool.annotations?.title ?? tool.name,
      description: tool.description ?? "",
      readOnly: tool.annotations?.readOnlyHint === true,
    }));
  } finally {
    await client.close();
    await server.close();
  }
}

/** Describes the CLI: every command and flag, the MCP tools and the AI tool setups. */
export async function cliReference(): Promise<CliReference> {
  const program = createProgram();
  const version = program.version() ?? "0.0.0";
  return {
    version,
    description: program.description(),
    globalOptions: program.options.map(optionReference),
    commands: program.commands.flatMap((command) => commandReferences(command, [])),
    mcpTools: await mcpTools(version),
    mcpCommand: { command: mcpCommand.command, args: [...mcpCommand.args] },
    aiTools: mcpSetups(aiTools.map((tool) => tool.id)).map((setup) => ({
      id: setup.tool,
      label: aiTools.find((tool) => tool.id === setup.tool)?.label ?? setup.tool,
      setup,
      quickest: mcpQuickest[setup.tool],
    })),
    initPrompts: initPromptSteps(),
    mergeView: mergeViewSample(),
    skill: { ...skillInstall },
    starter: await starterReference(version),
    motionPreset: motionPresetReference(),
    effect: effectReference(),
  };
}
