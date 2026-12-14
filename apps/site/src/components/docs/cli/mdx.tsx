import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import reference from "kolamui/reference.json" with { type: "json" };
import type { ComponentProps, ReactNode } from "react";
import { phaseContext } from "@/lib/build";
import { exampleLines, kolamJsonOptions, type OptionRow } from "@/lib/kolam-json-doc";
import { source } from "@/lib/source";
import { VariantPicker } from "./build-on-kolam";
import {
  Columns,
  DevPreview,
  ItemTypes,
  KeyHints,
  Labelled,
  MergeViewPicture,
  PublishBuild,
  PublishManifest,
  RegistryStarter,
  StarterComponent,
  StarterManifestEntry,
  ThemeSwitchSample,
} from "./docs-blocks";
import { InitFlag, InitFlags, InitReplay } from "./init-replay";
import { KolamJsonExample, KolamJsonOptions } from "./kolam-json-explorer";
import { AgentExample, AgentSkillInstall, McpClients, McpTools, ToolStep } from "./mcp-docs";

/** The AI tools `kolam init` preselects, read from the CLI. */
export function defaultAiTools(): string[] {
  const initial = reference.initPrompts.find((step) => step.key === "ai")?.initial;
  return Array.isArray(initial) ? initial : [];
}

/** The kolam.json options, each linking to its docs page only when this build publishes it. */
export function publishedOptions(): OptionRow[] {
  return kolamJsonOptions({ defaultAiTools: defaultAiTools(), phaseContext }).map((row) => {
    if (!row.link) return row;
    const slugs = row.link.href
      .replace(/^\/docs\/?/, "")
      .split("/")
      .filter(Boolean);
    if (source.getPage(slugs)) return row;
    const { link: _link, ...rest } = row;
    return rest;
  });
}

function KolamJsonExampleBlock() {
  return (
    <KolamJsonExample
      lines={exampleLines(reference.version, defaultAiTools())}
      rows={publishedOptions()}
    />
  );
}

function KolamJsonOptionsBlock() {
  return <KolamJsonOptions rows={publishedOptions()} />;
}

/** A group label between commands on the CLI reference, such as SET UP. */
function CliSectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="not-prose mt-10 mb-2 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
      {children}
    </p>
  );
}

/** The note under the init page's All flags table. */
function InitNote({ children }: { children: ReactNode }) {
  return (
    <div className="text-muted-foreground text-sm [&_code]:font-mono [&_code]:text-foreground [&_code]:text-xs">
      {children}
    </div>
  );
}

/** A Markdown table: the library's table, scrolling sideways inside its own frame. */
function MdTable(props: ComponentProps<"table">) {
  return (
    <div className="not-prose my-4 overflow-x-auto rounded-card border border-border [&_code]:font-mono [&_code]:text-[0.8125rem] [&_del]:text-muted-foreground">
      <Table {...props} />
    </div>
  );
}

/** Components the CLI and registry docs pages use in MDX. */
export const cliMdxComponents = {
  table: MdTable,
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: TableHead,
  td: TableCell,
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
  KolamJsonExample: KolamJsonExampleBlock,
  KolamJsonOptions: KolamJsonOptionsBlock,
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
