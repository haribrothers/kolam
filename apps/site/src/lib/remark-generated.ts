import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { phaseContextFromEnv } from "@internal/config/flags";
import { type CliDefinitions, cliReferenceModel, type FlagRow } from "./cli-reference.ts";
import { siteEnvironmentFromEnv } from "./release.ts";
import { shadcnTables } from "./shadcn-map.ts";

// Expands placeholders in MDX into real Markdown when a page is compiled, so generated sections
// get headings in "On this page", search entries and plain Markdown:
// - <GeneratedCliReference /> → every command, flag, exit code and environment variable, read
//   from the CLI's own definitions;
// - <GeneratedShadcnMap table="variables" | "components" /> → the migration mapping tables, read
//   from the map the migration itself uses.

interface MdNode {
  type: string;
  children?: MdNode[];
  value?: string;
  name?: string | null;
  depth?: number;
  url?: string;
  lang?: string;
  align?: (string | null)[];
  attributes?: { type: string; name: string; value: unknown }[];
  data?: Record<string, unknown>;
}

// Read when a page compiles, never when the site runs.
const readJson = (specifier: string) =>
  JSON.parse(readFileSync(createRequire(import.meta.url).resolve(specifier), "utf8")) as unknown;

const text = (value: string): MdNode => ({ type: "text", value });
const code = (value: string): MdNode => ({ type: "inlineCode", value });
const paragraph = (...children: MdNode[]): MdNode => ({ type: "paragraph", children });
const heading = (depth: number, value: string): MdNode => ({
  type: "heading",
  depth,
  children: [text(value)],
});
const jsx = (name: string, attributes: Record<string, string>, children: MdNode[] = []) => ({
  type: "mdxJsxFlowElement",
  name,
  attributes: Object.entries(attributes).map(([key, value]) => ({
    type: "mdxJsxAttribute",
    name: key,
    value,
  })),
  children,
});

function table(head: string[], rows: MdNode[][][]): MdNode {
  const row = (cells: MdNode[][]): MdNode => ({
    type: "tableRow",
    children: cells.map((children) => ({ type: "tableCell", children })),
  });
  return {
    type: "table",
    align: head.map(() => null),
    children: [row(head.map((cell) => [text(cell)])), ...rows.map(row)],
  };
}

const flagTable = (flags: FlagRow[]) =>
  table(
    ["Flag", "Type", "Default", "Description"],
    flags.map((flag) => [
      [code(flag.flag)],
      [code(flag.type)],
      [flag.default === "—" ? text("—") : code(flag.default)],
      [text(flag.description)],
    ]),
  );

function cliReferenceNodes(): MdNode[] {
  const model = cliReferenceModel(readJson("kolamui/reference.json") as CliDefinitions, {
    environment: siteEnvironmentFromEnv(process.env),
    phaseContext: phaseContextFromEnv(process.env),
  });
  const nodes: MdNode[] = [
    paragraph(
      text("Generated from the CLI's command definitions, "),
      code(`kolam ${model.version}`),
      text("."),
    ),
    heading(2, "Commands"),
  ];
  for (const section of model.sections) {
    nodes.push(jsx("CliSectionLabel", {}, [text(section.title)]));
    for (const command of section.commands) {
      nodes.push(heading(3, command.name));
      nodes.push(paragraph(text(command.description)));
      nodes.push({ type: "code", lang: "text", value: command.usage });
      nodes.push(
        command.flags.length > 0
          ? flagTable(command.flags)
          : paragraph(
              text("No flags of its own. "),
              { type: "link", url: "#global-flags", children: [text("Global flags")] },
              text(" apply."),
            ),
      );
    }
  }
  nodes.push(heading(2, "Global flags"), paragraph(text("Every command accepts these.")));
  nodes.push(flagTable(model.globalFlags));
  nodes.push(
    heading(2, "Exit codes"),
    paragraph(
      text(
        "Lines starting with ✖ are errors. Lines starting with ! are warnings and exit 0, unless you pass ",
      ),
      code("--strict"),
      text("."),
    ),
    table(
      ["Code", "Meaning", "Error codes"],
      model.exitCodes.map((row) => [
        [code(String(row.code))],
        [text(row.meaning)],
        row.errors.length > 0
          ? row.errors.flatMap((error, i) => (i === 0 ? [code(error)] : [text(" "), code(error)]))
          : [text("—")],
      ]),
    ),
  );
  nodes.push(
    heading(2, "Environment"),
    table(
      ["Variable", "Description"],
      model.environment.map((row) => [[code(row.name)], [text(row.description)]]),
    ),
  );
  return nodes;
}

function shadcnMapNodes(which: string): MdNode[] {
  const tables = shadcnTables(readJson("kolamui/migrate/shadcn-map.json"));
  if (which === "variables") {
    return [
      table(
        ["shadcn/ui variable", "Kolam token"],
        tables.variables.map((row) => [[code(row.from)], [code(row.to)]]),
      ),
    ];
  }
  if (which === "components") {
    return [
      table(
        ["shadcn/ui component", "Kolam item"],
        tables.components.map((row) => [[code(row.from)], [code(row.to)]]),
      ),
    ];
  }
  throw new Error(`<GeneratedShadcnMap table="${which}" /> must be "variables" or "components".`);
}

function attribute(node: MdNode, name: string): string | undefined {
  const found = node.attributes?.find((a) => a.name === name);
  return typeof found?.value === "string" ? found.value : undefined;
}

function expand(node: MdNode): MdNode[] | null {
  if (node.type !== "mdxJsxFlowElement") return null;
  if (node.name === "GeneratedCliReference") return cliReferenceNodes();
  if (node.name === "GeneratedShadcnMap") return shadcnMapNodes(attribute(node, "table") ?? "");
  return null;
}

function walk(parent: MdNode): void {
  if (!parent.children) return;
  const next: MdNode[] = [];
  for (const child of parent.children) {
    const replaced = expand(child);
    if (replaced) next.push(...replaced);
    else {
      walk(child);
      next.push(child);
    }
  }
  parent.children = next;
}

/** The remark plugin: runs before the heading and outline plugins, so generated headings count. */
export function remarkGenerated() {
  return (tree: MdNode) => walk(tree);
}
