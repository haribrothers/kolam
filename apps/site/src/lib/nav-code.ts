import type { CodeSource } from "./live-playground/code.ts";
import * as content from "./nav-content.ts";

/**
 * What each navigation and pointer effect's code writes around its controls: the content its
 * playground shows, read from the content the preview itself uses.
 */

type Extra = Pick<CodeSource, "declarations" | "fixed" | "children">;

const quoted = JSON.stringify;
const list = (name: string, rows: readonly object[]) =>
  `const ${name} = [\n${rows
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${quoted(value)}`)
          .join(", ")} },`,
    )
    .join("\n")}\n]`;
const pick = <T extends object>(rows: readonly T[], ...keys: (keyof T)[]) =>
  rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key]])));

export const navCode: Readonly<Record<string, Extra>> = {
  "nav-pill": {
    declarations: list("links", pick(content.pages, "label", "href")),
    fixed: ["links={links}"],
  },
};
