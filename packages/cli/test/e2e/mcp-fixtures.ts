import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { integrity } from "@kolamui/registry";
import { project, type TestItem } from "./support";

const pricingDocs = `# Pricing with billing switch

Three plans with a monthly and yearly switch.

## Usage

\`\`\`tsx
import { Pricing02 } from "@/components/blocks/pricing-02/pricing-02";

export default function Page() {
  return <Pricing02 />;
}
\`\`\`

## Accessibility

- The billing switch is a radio group: arrow keys move between monthly and yearly.
- Each plan is a list with a heading, so screen readers can jump between plans.
`;

/** Kolam's side of the fake registry: three pricing blocks and the components they use. */
export const kolamItems: TestItem[] = [
  {
    name: "badge",
    title: "Badge",
    summary: "A small status label.",
    files: {
      "registry/ui/badge.tsx":
        'export function Badge(props: { children?: unknown }) {\n  return <span className="rounded-badge bg-accent-subtle">{String(props.children)}</span>;\n}\n',
    },
  },
  {
    name: "segmented-control",
    title: "Segmented control",
    summary: "Pick one of a few options.",
    files: {
      "registry/ui/segmented-control.tsx":
        "export function SegmentedControl() {\n  return null;\n}\n",
    },
  },
  {
    name: "button",
    title: "Button",
    summary: "Starts an action.",
    files: {
      "registry/ui/button.tsx":
        'export function Button(props: { size?: string; children?: unknown }) {\n  return <button type="button">{String(props.children)}</button>;\n}\n',
    },
  },
  {
    name: "pricing-02",
    kind: "block",
    title: "Pricing with billing switch",
    summary: "Three plans with a monthly and yearly switch.",
    uses: ["segmented-control", "badge"],
    packages: ["clsx"],
    docs: pricingDocs,
    files: {
      "registry/blocks/pricing-02.tsx":
        'import { Badge } from "@/components/ui/badge";\nimport { SegmentedControl } from "@/components/ui/segmented-control";\n\nexport function Pricing02() {\n  return [Badge, SegmentedControl];\n}\n',
    },
  },
  {
    name: "pricing-01",
    kind: "block",
    title: "Pricing",
    summary: "Three plans side by side.",
    files: {
      "registry/blocks/pricing-01.tsx": "export function Pricing01() {\n  return null;\n}\n",
    },
  },
  {
    name: "hero-01",
    kind: "block",
    title: "Hero",
    summary: "A headline with two actions.",
    files: { "registry/blocks/hero-01.tsx": "export function Hero01() {\n  return null;\n}\n" },
  },
];

/** A third-party registry with one pricing item and one that wants npm packages. */
export const acmeItems: TestItem[] = [
  {
    name: "pricing-table",
    kind: "block",
    title: "Acme pricing table",
    summary: "Plans in a comparison table, billed monthly or yearly.",
    files: {
      "registry/blocks/pricing-table.tsx": "export function PricingTable() {\n  return null;\n}\n",
    },
  },
  {
    name: "data-card",
    title: "Data card",
    summary: "A card with a number and a trend.",
    packages: ["acme-charts"],
    files: { "registry/ui/data-card.tsx": "export function DataCard() {\n  return null;\n}\n" },
  },
];

/**
 * A fixture app whose import alias points at the project root (`@/*` → `./*`), so items land in
 * components/ui and components/blocks, with a kolam.json and the given extra settings.
 */
export async function rootAliasProject(extra: Record<string, unknown> = {}): Promise<string> {
  const dir = await project("next-app");
  const tsconfig = JSON.parse(await readFile(path.join(dir, "tsconfig.json"), "utf8"));
  tsconfig.compilerOptions.paths = { "@/*": ["./*"] };
  await writeFile(path.join(dir, "tsconfig.json"), JSON.stringify(tsconfig, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }, null, 2),
  );
  return dir;
}

/** Every file in a project (node_modules left out) with its hash, to prove nothing changed. */
export async function snapshot(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (folder: string) => {
    for (const entry of await readdir(path.join(dir, folder), { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const relative = path.posix.join(folder, entry.name);
      if (entry.isDirectory()) await walk(relative);
      else out[relative] = integrity(await readFile(path.join(dir, relative)));
    }
  };
  await walk(".");
  return out;
}
