import { threeWayMerge } from "@kolamui/registry";
import type { RegistryItem } from "@kolamui/schema";
import type { FilePlan, Resolved } from "../install";
import { createState } from "./model";
import { plainPaint, renderMergeView } from "./render";

const lines = (...l: string[]) => `${l.join("\n")}\n`;

const entry = (name: string): Resolved => ({
  source: { id: name, name, registry: "kolam", config: { baseUrl: "", headers: {} } },
  item: { name, version: "1.4.0" } as RegistryItem,
  requested: true,
});

/**
 * The merge view after `kolam add dialog button` when button.tsx was edited and 1.4.0 changes the
 * same line: one conflict in the variants, sizes merged from the registry. Rendered by the merge
 * view itself as plain text, so documentation shows it exactly as the terminal does.
 */
export function mergeViewSample(columns = 120): string {
  const head = ["const buttonVariants = tv({", "  variants: {", "    variant: {"];
  const variants = (last: string) => [
    '      default: "bg-primary text-primary-foreground",',
    '      outline: "border border-input bg-background",',
    '      ghost: "hover:bg-muted",',
    last,
    "    },",
  ];
  const sizes = (sm: string, md: string) => ["    size: {", sm, md, "    },", "  },", "});"];
  const oldSizes = sizes('      sm: "h-8 px-3 text-xs",', '      md: "h-9 px-4",');
  const newSizes = sizes(
    '      sm: "h-control-sm px-3 text-xs",',
    '      md: "h-control-md px-4",',
  );
  const base = lines(...head, ...variants('      link: "text-primary",'), ...oldSizes);
  const yours = lines(
    ...head,
    ...variants('      brand: "bg-brand text-brand-foreground",'),
    ...oldSizes,
  );
  const theirs = lines(
    ...head,
    ...variants('      link: "text-primary underline-offset-4",'),
    ...newSizes,
  );
  const sections = [
    { label: "Variants", from: 3, to: 8 },
    { label: "Sizes", from: 9, to: 12 },
  ];
  const plans: FilePlan[] = [
    {
      entry: entry("button"),
      path: "components/ui/button.tsx",
      theirs: Buffer.from(theirs),
      yours: Buffer.from(yours),
      status: "conflict",
      hunks: threeWayMerge(base, yours, theirs, sections),
      choices: new Map(),
      fromVersion: "1.3.0",
    },
    {
      entry: entry("dialog"),
      path: "components/ui/dialog.tsx",
      theirs: Buffer.from("x\n".repeat(142)),
      yours: null,
      status: "written",
      choices: new Map(),
    },
    {
      entry: entry("button-spinner"),
      path: "components/ui/button-spinner.tsx",
      theirs: Buffer.from("y\n".repeat(18)),
      yours: null,
      status: "written",
      choices: new Map(),
    },
  ];
  return renderMergeView(createState(plans), columns, plainPaint);
}
