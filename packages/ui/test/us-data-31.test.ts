// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

/** The 16 table examples on the Tables gallery, in the gallery's order. */
const tableExamples = [
  "table-basic",
  "table-sorting",
  "table-search",
  "table-facets",
  "table-row-selection",
  "table-row-actions",
  "table-export-csv",
  "table-column-visibility",
  "table-pinned-columns",
  "table-expandable-rows",
  "table-sub-rows",
  "table-grouping",
  "table-inline-editing",
  "table-states",
  "table-cards-on-phones",
  "table-virtual-rows",
];

interface BlockItem {
  name: string;
  kind: string;
  title: string;
  summary: string;
  packages: string[];
  uses: string[];
  meta: { group: string; preview: string; features: string[]; keywords: string[] };
}

const blocks = new URL("../blocks/", import.meta.url);
const read = (name: string, file: string) => readFile(new URL(`${name}/${file}`, blocks), "utf8");

describe("US-DATA-31 Install any table example with kolam add", () => {
  it("has a block folder for each of the 16 examples and no other table- block", async () => {
    const folders = (await readdir(blocks)).filter((name) => name.startsWith("table-"));
    expect(folders.sort()).toEqual([...tableExamples].sort());
  });

  describe.each(tableExamples)("%s", (name) => {
    it("is a block with a title, a one-line description, a gallery link and TanStack Table", async () => {
      const item = JSON.parse(await read(name, "item.json")) as BlockItem;
      expect(item.name).toBe(name);
      expect(item.kind).toBe("block");
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.summary).toMatch(/\.$/);
      expect(item.summary).not.toContain("\n");
      expect(item.packages).toContain("@tanstack/react-table");
      expect(item.meta.preview).toBe(`/data/tables#${name}`);
      expect(item.meta.group.length).toBeGreaterThan(0);
      expect(item.meta.features.length).toBeGreaterThan(0);
      expect(item.meta.keywords).toContain("table");
    });

    it("ships its example file and its data.ts, and uses every item it imports", async () => {
      const files = (await readdir(new URL(`${name}/`, blocks))).sort();
      expect(files).toEqual(["data.ts", "item.json", `${name}.tsx`]);
      const item = JSON.parse(await read(name, "item.json")) as BlockItem;
      const source = await read(name, `${name}.tsx`);
      const imported = new Set(
        [...source.matchAll(/from "\.\.\/\.\.\/(?:src|lib)\/([a-z-]+)/g)].map((m) => m[1]),
      );
      expect([...imported].sort()).toEqual([...item.uses].sort());
      expect(source).toMatch(/from "\.\/data"/);
    });

    it("has sample data with Indian and global names (D-032)", async () => {
      const data = await read(name, "data.ts");
      expect(data).toMatch(/Meera|Priya|Ananya|Arjun|Ravi|Anjali/);
      expect(data).toMatch(/Hannah|Sofia|Kenji|Lucas|Emma/);
    });
  });
});
