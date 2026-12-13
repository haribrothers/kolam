import { asMarkdown, md } from "fumadocs-core/server";
import reference from "kolamui/reference.json" with { type: "json" };
import type { ReactNode } from "react";
import { readInitOutputs } from "@/lib/generated-data";
import { initRun } from "@/lib/init-run";
import { itemTypes } from "@/lib/item-types";
import { exampleLines } from "@/lib/kolam-json-doc";
import {
  clientConfig,
  hostedEndpoint,
  quickestLines,
  readOnlyFlag,
  skillTeaches,
} from "@/lib/mcp-clients";
import { buildSample, sampleManifest } from "@/lib/publish-sample";
import { starterNotes } from "@/lib/starter-notes";
import { initPrompts } from "./init-replay";
import { mcpClients, mcpTools } from "./mcp-docs";
import { defaultAiTools, publishedOptions } from "./mdx";

// The Markdown form of the CLI and registry docs components. Interactive pieces keep everything
// they can show: every prompt and option, every client's setup, every built file.

function fence(code: string, language = ""): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${language}\n${code.replace(/\n+$/, "")}\n${ticks}\n\n`;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

async function InitReplay() {
  asMarkdown();
  const run = initRun(await readInitOutputs());
  const prompts = initPrompts()
    .map((prompt) => {
      const options = prompt.options
        .map((option) => {
          const chosen = prompt.initial.includes(option.value) ? " (default)" : "";
          return `  - ${option.label}${option.hint ? `: ${option.hint}` : ""}${option.note ? ` · ${option.note}` : ""}${chosen}`;
        })
        .join("\n");
      const flag = prompt.flag ? ` (\`${prompt.flag}\`)` : "";
      return `- **${prompt.step}**${flag}: ${prompt.message}\n${options}`;
    })
    .join("\n");
  const transcript = [
    "$ npx kolamui@latest init --yes",
    run.versionLine,
    ...run.checks,
    "",
    ...run.after,
  ].join("\n");
  return md`${`init checks the project (${run.framework}), then asks:\n\n${prompts}\n\nWith every default it prints:\n\n${fence(transcript, "text")}and writes this \`kolam.json\`:\n\n${fence(run.kolamJson, "json")}`}`;
}

function InitFlags({ children }: { children: ReactNode }) {
  asMarkdown();
  return md`## All flags\n\n| Flag | What it skips | Example |\n| --- | --- | --- |\n${children}\n`;
}

async function InitFlag({
  flag,
  example,
  children,
}: {
  flag: string;
  example: string;
  children: ReactNode;
}) {
  asMarkdown();
  const text = cell(await md`${children}`);
  return `| \`${cell(flag)}\` | ${text} | \`${cell(example)}\` |\n`;
}

function InitNote({ children }: { children: ReactNode }) {
  asMarkdown();
  return md`\n${children}\n\n`;
}

function KolamJsonExample() {
  asMarkdown();
  const lines = exampleLines(reference.version, defaultAiTools());
  return fence(lines.map((line) => line.text).join("\n"), "json");
}

function KolamJsonOptions() {
  asMarkdown();
  const rows = publishedOptions().map(
    (row) =>
      `| \`${cell(row.key)}\` | \`${cell(row.type)}\` | ${row.default === "—" ? "—" : `\`${cell(row.default)}\``} | ${row.flag === "—" ? "—" : `\`${cell(row.flag)}\``} | ${cell(row.usedBy)} | ${cell(row.description)} |`,
  );
  return `| Key | Type | Default | Flag | Used by | What it does |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n\n`;
}

function Columns({ children }: { children: ReactNode }) {
  asMarkdown();
  return children;
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  asMarkdown();
  return md`**${label}**\n\n${children}\n\n`;
}

function KeyHints({ hints }: { hints: [string, string][] }) {
  asMarkdown();
  return `Keys: ${hints.map(([keys, label]) => `\`${keys}\` ${label}`).join(" · ")}\n\n`;
}

function MergeViewPicture({ caption }: { alt: string; caption: string }) {
  asMarkdown();
  return `${fence(reference.mergeView, "text")}${caption}\n\n`;
}

function RegistryStarter() {
  asMarkdown();
  const { steps, files } = reference.starter;
  const kind = steps.find((step) => step.key === "kind");
  const projects = (kind?.options ?? [])
    .map((option) => {
      const list = (files[option.value as keyof typeof files] ?? [])
        .map((file) => `- \`${file}\`${starterNotes[file] ? `: ${starterNotes[file]}` : ""}`)
        .join("\n");
      const hint = (option as { hint?: string }).hint;
      return `**${option.label}**${hint ? ` (${hint})` : ""}\n\n${list}`;
    })
    .join("\n\n");
  return `${fence("$ npx kolamui@latest registry init", "text")}It asks "${kind?.message}" and creates these files. Kolam stays a dependency.\n\n${projects}\n\n`;
}

function StarterComponent() {
  asMarkdown();
  const { path, content } = reference.starter.component;
  return `\`${path}\`\n\n${fence(content, "tsx")}`;
}

function StarterManifestEntry() {
  asMarkdown();
  return `\`kolam-registry.json\`\n\n${fence(JSON.stringify(reference.starter.manifestEntry, null, 2), "json")}`;
}

function DevPreview() {
  asMarkdown();
  return "The preview shows `data-card` in light, dark, loading and in the Acme theme.\n\n";
}

function ItemTypes() {
  asMarkdown();
  const list = itemTypes()
    .map((type) => `- \`${type.kind}\`: ${type.description}`)
    .join("\n");
  return `**Item types**\n\n${list}\n\n`;
}

function PublishManifest() {
  asMarkdown();
  return `\`kolam-registry.json\`\n\n${fence(JSON.stringify(sampleManifest, null, 2), "json")}`;
}

async function PublishBuild() {
  asMarkdown();
  const { items, indexLine } = await buildSample();
  const output = ["$ npx kolamui build", ...items.map((item) => item.line), indexLine].join("\n");
  const built = items
    .map((item) => `\`public/r/${item.name}.json\`\n\n${fence(item.json, "json")}`)
    .join("");
  return `${fence(output, "text")}${built}`;
}

function ThemeSwitchSample() {
  asMarkdown();
  return "The sample card (Active members · 1,284 · +12% · View members) is the same code in the Kolam, Peacock and Acme themes; only the tokens change.\n\n";
}

function VariantPicker() {
  asMarkdown();
  return 'The preview shows Kolam\'s variants (default, secondary, outline, ghost, destructive) and the new one: `<Button variant="brand">`.\n\n';
}

function McpClients() {
  asMarkdown();
  const clients = mcpClients()
    .map((client) => {
      const quick = client.quickest;
      const quickest =
        quick.kind === "command"
          ? fence(quickestLines(quick, false), "text")
          : `${quick.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}\n\n`;
      const config = clientConfig(client.setup, false);
      return `### ${client.label}\n\nQuickest:\n\n${quickest}${quick.note}\n\nOr add it yourself to \`${config.where}\`:\n\n${fence(config.text, config.json ? "json" : "text")}`;
    })
    .join("");
  return `${clients}For tools that only connect over HTTP, use the hosted endpoint ${hostedEndpoint}. Read-only without a token.\n\nRead-only mode: add \`${readOnlyFlag}\` after \`mcp\` to start the server without the tools that write files.\n\n`;
}

function McpTools() {
  asMarkdown();
  const list = mcpTools()
    .map(
      (tool) =>
        `- \`${tool.name}\` (${tool.readOnly ? "Read" : "Writes files"}): ${tool.description}`,
    )
    .join("\n");
  return `${list}\n\n`;
}

function AgentSkillInstall() {
  asMarkdown();
  const { command, output, note } = reference.skill;
  const teaches = skillTeaches.map((line) => `- ${line}`).join("\n");
  return `${fence(`$ ${command}\n✔ ${output}`, "text")}${note}\n\nWhat it teaches your agent:\n\n${teaches}\n\n`;
}

function AgentExample({ request, children }: { request: string; children: ReactNode }) {
  asMarkdown();
  return md`**You:** ${request}\n\n${children}`;
}

function ToolStep({
  tool,
  summary,
  timing,
  input,
  output,
}: {
  tool: string;
  summary: string;
  timing: string;
  input: string;
  output: string[];
}) {
  asMarkdown();
  return `- \`${tool}\`: ${summary} (${timing})\n\n  Input: \`${input}\`\n\n${fence(output.join("\n"), "text")}`;
}

function CliSectionLabel({ children }: { children: ReactNode }) {
  asMarkdown();
  return md`**${children}**\n\n`;
}

export const cliMarkdownComponents = {
  AgentExample,
  AgentSkillInstall,
  CliSectionLabel,
  Columns,
  DevPreview,
  InitFlag,
  InitFlags,
  InitNote,
  InitReplay,
  ItemTypes,
  KeyHints,
  KolamJsonExample,
  KolamJsonOptions,
  Labelled,
  McpClients,
  McpTools,
  MergeViewPicture,
  PublishBuild,
  PublishManifest,
  RegistryStarter,
  StarterComponent,
  StarterManifestEntry,
  ThemeSwitchSample,
  ToolStep,
  VariantPicker,
};
