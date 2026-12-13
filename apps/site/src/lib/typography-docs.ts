import type { Typography } from "@kolamui/tokens";
import { roleNames, type ScaleRow, scaleRows } from "./type-page.ts";

/** What each type token is for, in the typography docs' table. */
const usedFor: Record<string, string> = {
  "display-xl": "Landing heroes",
  display: "Page heroes",
  h1: "Page titles",
  h2: "Sections",
  h3: "Card and dialog titles",
  h4: "Small titles",
  lead: "Intro paragraphs",
  body: "Running text",
  ui: "Buttons, inputs, menus",
  "ui-strong": "Button labels, active tabs",
  small: "Help text",
  caption: "Table meta, timestamps",
  overline: "Labels above groups",
  code: "Code, commands, keys",
};

/** One row of the docs' type scale table. */
export interface ScaleTableRow {
  token: string;
  size: string;
  weight: number;
  tracking: string;
  font: string;
  usedFor: string;
}

const tracking = (row: ScaleRow) =>
  row.letterSpacing?.endsWith("em")
    ? `${Number.parseFloat(row.letterSpacing) > 0 ? "+" : ""}${
        Math.round(Number.parseFloat(row.letterSpacing) * 1000) / 10
      }%`
    : "0";

/** The type scale as the docs list it: every token from `.display-xl` to `.code`. */
export function scaleTable(type: Typography): ScaleTableRow[] {
  return scaleRows(type).map((row) => ({
    token: `.${row.name}`,
    size: `${Number.parseFloat(row.fontSize)} / ${
      typeof row.lineHeight === "string" ? Number.parseFloat(row.lineHeight) : row.lineHeight
    }`,
    weight: row.fontWeight,
    tracking: tracking(row),
    font: roleNames[row.role],
    usedFor: usedFor[row.name] ?? "",
  }));
}

/** The type scale table as Markdown, for `/docs/typography.md`. */
export function scaleTableMarkdown(type: Typography): string {
  const rows = scaleTable(type).map(
    (row) =>
      `| \`${row.token}\` | ${row.size} | ${row.weight} | ${row.tracking} | ${row.font} | ${row.usedFor} |`,
  );
  return `| Class | Size / line | Weight | Tracking | Font | Used for |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n\n`;
}
