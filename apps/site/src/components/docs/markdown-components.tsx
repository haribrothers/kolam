import { hasPhaseShipped, type Phase } from "@internal/config/flags";
import { tokens } from "@kolamui/tokens";
import { asMarkdown, md } from "fumadocs-core/server";
import type { ReactNode } from "react";
import { phaseContext } from "@/lib/build";
import { readInitOutputs } from "@/lib/generated-data";
import { componentsFolder, guideTabLabels, manualKolamJson } from "@/lib/init-output";
import { licenceFileUrl } from "@/lib/site-nav";
import {
  type TokenRow,
  tokenReference,
  tokenTabLabels,
  tokenTabs,
  tokenTiers,
} from "@/lib/token-reference";
import { aiDocsFiles, copyActions, copyPromptSample } from "./ai-docs-content";
import { cliMarkdownComponents } from "./cli/markdown";
import { detectedOutputs, terminalText, useItCode } from "./install-guide";

/**
 * The Markdown form of each MDX component, for `/docs/<slug>.md`, llms-full.txt and "Copy page as
 * Markdown". Interactive pieces keep their content and code: every framework's steps, every token
 * group, the whole theme block.
 */

/** A fenced code block, with a fence longer than any run of backticks inside. */
export function fence(code: string, language = ""): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${language}\n${code.replace(/\n+$/, "")}\n${ticks}\n\n`;
}

async function Cards({ children }: { children: ReactNode }) {
  asMarkdown();
  // One list: the cards' items without blank lines between them.
  return `${(await md`${children}`).replace(/\n{2,}/g, "\n").trim()}\n\n`;
}

async function Card({
  title,
  href,
  description,
  command,
  children,
}: {
  title: string;
  href?: string;
  description?: string;
  command?: string;
  children?: ReactNode;
}) {
  asMarkdown();
  const name = title.replace(/\s*→$/, "");
  const text = description ?? (await md`${children}`).replace(/\s+/g, " ").trim();
  const lead = href ? `[${name}](${href})` : `**${name}**`;
  return `- ${lead}${command ? ` (\`${command}\`)` : ""}${text ? `: ${text}` : ""}\n`;
}

function WhenShipped({ phase, children }: { phase: Phase; children: ReactNode }) {
  asMarkdown();
  return hasPhaseShipped(phase, phaseContext) ? children : null;
}

function UntilShipped({ phase, children }: { phase: Phase; children: ReactNode }) {
  asMarkdown();
  return hasPhaseShipped(phase, phaseContext) ? null : children;
}

function LicenceFileLink() {
  asMarkdown();
  return `[View the LICENSE file on GitHub](${licenceFileUrl})\n\n`;
}

function FrameworkGuide({ children }: { children: ReactNode }) {
  asMarkdown();
  return children;
}

async function Framework({ id, children }: { id: string; children: ReactNode }) {
  asMarkdown();
  const outputs = await readInitOutputs();
  const shown = id
    .split(/\s+/)
    .filter(
      (tab) =>
        tab === "manual" || outputs.frameworks[tab as keyof typeof outputs.frameworks]?.detected,
    );
  if (shown.length === 0) return null;
  const label = shown.map((tab) => guideTabLabels[tab as keyof typeof guideTabLabels]).join(", ");
  return md`**${label}**\n\n${children}\n\n`;
}

async function InitTerminal() {
  asMarkdown();
  const outputs = await readInitOutputs();
  return detectedOutputs(outputs)
    .map(
      ([id, output]) =>
        `**${guideTabLabels[id]}**\n\n${fence(terminalText(outputs, output), "text")}`,
    )
    .join("");
}

async function ComponentsFolder() {
  asMarkdown();
  const outputs = await readInitOutputs();
  return detectedOutputs(outputs)
    .map(([id, output]) => `\`${componentsFolder(output)}\` (${guideTabLabels[id]})`)
    .join(", ");
}

async function UseIt() {
  asMarkdown();
  const outputs = await readInitOutputs();
  return detectedOutputs(outputs)
    .map(([id, output]) => `**${guideTabLabels[id]}**\n\n${fence(useItCode(output), "tsx")}`)
    .join("");
}

async function ManualSetup() {
  asMarkdown();
  const output = (await readInitOutputs()).frameworks.vite;
  const install = output.install ?? `npm install ${(output.packages ?? []).join(" ")}`;
  return [
    "Kolam needs React 19, TypeScript and Tailwind CSS 4. Do what init does, by hand:\n\n",
    `1. Install the packages components and the theme use:\n\n${fence(install, "bash")}`,
    `2. Paste the theme tokens right after \`@import "tailwindcss";\` in the CSS file that imports Tailwind:\n\n${fence(output.themeBlock ?? "", "css")}`,
    `3. Add the \`cn()\` helper as \`${output.utilsPath ?? "src/lib/utils.ts"}\`:\n\n${fence(output.utils ?? "", "ts")}`,
    `4. Create \`kolam.json\` in the project root, with your CSS file and import aliases:\n\n${fence(manualKolamJson(output), "json")}`,
  ].join("");
}

function Callout({ title, children }: { title?: string; children?: ReactNode }) {
  asMarkdown();
  return md.linePrefix("> ")`${title ? `**${title}**\n\n` : ""}${children}`;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

function tokenTable(tab: (typeof tokenTabs)[number], rows: TokenRow[]): string {
  const colour = tab === "colour";
  const header = colour
    ? "| Token | Light | Dark | Tailwind | Used for |\n| --- | --- | --- | --- | --- |"
    : "| Token | Value | Tailwind | Used for |\n| --- | --- | --- | --- |";
  const body = rows.map((row) => {
    const tailwind = row.tailwind ? `\`${row.tailwind}\`` : "—";
    const contrast = row.contrast ? ` (high contrast ${row.contrast})` : "";
    if (colour) {
      return `| \`${row.token}\` | ${cell(`${row.light ?? row.value ?? ""}${contrast}`)} | ${cell(row.dark ?? row.value ?? "")} | ${tailwind} | ${cell(row.usedFor)} |`;
    }
    const value = row.value ?? `${row.light} (dark ${row.dark})`;
    return `| \`${row.token}\` | ${cell(`${value}${contrast}`)} | ${tailwind} | ${cell(row.usedFor)} |`;
  });
  return `### ${tokenTabLabels[tab]}\n\n${header}\n${body.join("\n")}\n\n`;
}

function TokenReference() {
  asMarkdown();
  const tiers = tokenTiers(tokens)
    .map((tier) => `- **${tier.title}**: ${tier.text} \`${tier.example}\``)
    .join("\n");
  const groups = tokenReference(tokens);
  return `${tiers}\n\n${tokenTabs.map((tab) => tokenTable(tab, groups[tab])).join("")}`;
}

async function ThemeBlockCode() {
  asMarkdown();
  return fence((await readInitOutputs()).frameworks.next.themeBlock ?? "", "css");
}

async function AiDocsFiles() {
  asMarkdown();
  const files = await aiDocsFiles();
  return `${files.map((file) => `- [${file.label}](${file.url})`).join("\n")}\n\n`;
}

function CopyPromptSample() {
  asMarkdown();
  const sample = copyPromptSample();
  const actions = copyActions.map((action) => `- **${action.label}**: ${action.text}`).join("\n");
  return `${actions}\n\nThe prompt "Copy prompt" copies for \`${sample.name}\`:\n\n${fence(sample.prompt, "text")}`;
}

export const markdownComponents = {
  Cards,
  Card,
  WhenShipped,
  UntilShipped,
  LicenceFileLink,
  FrameworkGuide,
  Framework,
  InitTerminal,
  ComponentsFolder,
  UseIt,
  ManualSetup,
  Callout,
  TokenReference,
  ThemeBlockCode,
  AiDocsFiles,
  CopyPromptSample,
  ...cliMarkdownComponents,
};
