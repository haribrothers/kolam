import { readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { blockFileCode, chartExampleNames, chartSections, installCommand } from "./chart-gallery";

describe("US-DATA-29 the Charts gallery", () => {
  it("lists the seven chart types in order, with 31 examples between them", () => {
    expect(chartSections.map((section) => [section.id, section.examples.length])).toEqual([
      ["area", 5],
      ["bar", 6],
      ["line", 5],
      ["donut", 6],
      ["radar", 3],
      ["radial", 3],
      ["kpi", 3],
    ]);
    expect(chartExampleNames).toHaveLength(31);
    expect(new Set(chartExampleNames).size).toBe(31);
  });

  it("shows every chart block in packages/ui and nothing else", async () => {
    const blocks = await readdir(new URL("../../../../packages/ui/blocks/", import.meta.url));
    expect([...chartExampleNames].sort()).toEqual(
      blocks.filter((name) => name.startsWith("chart-")).sort(),
    );
  });

  it("marks radar and radial as new types, and only the interactive cards as wide", () => {
    expect(chartSections.filter((s) => s.newType).map((s) => s.id)).toEqual(["radar", "radial"]);
    const wide = chartSections.flatMap((s) => s.examples.filter((e) => e.wide).map((e) => e.name));
    expect(wide).toEqual(["chart-area-interactive", "chart-line-interactive"]);
  });

  it("copies npx kolamui add with the block's name", () => {
    expect(installCommand("chart-radar-grid")).toBe("npx kolamui add chart-radar-grid");
  });

  it("reads one file's code out of the block's markdown", () => {
    const markdown = [
      "# Area chart",
      "",
      "## Code",
      "",
      "### `chart-area-default.tsx`",
      "",
      "```tsx",
      "export function ChartAreaDefault() {}",
      "```",
      "",
      "### `data.ts`",
      "",
      "```ts",
      "export const revenue = [];",
      "```",
      "",
    ].join("\n");
    expect(blockFileCode(markdown, "chart-area-default.tsx")).toBe(
      "export function ChartAreaDefault() {}\n",
    );
    expect(blockFileCode(markdown, "data.ts")).toBe("export const revenue = [];\n");
    expect(blockFileCode(markdown, "missing.ts")).toBeUndefined();
  });
});
