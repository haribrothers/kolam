// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const blocks = new URL("../blocks/", import.meta.url);

interface BlockItem {
  name: string;
  kind: string;
  title: string;
  summary: string;
  uses: string[];
  meta: { category: string; preview: string };
}

const names = (await readdir(blocks)).filter((name) => name.startsWith("chart-")).sort();
const read = (name: string, file: string) => readFile(new URL(`${name}/${file}`, blocks), "utf8");

describe("US-DATA-31 chart example blocks", () => {
  it("has 31 chart examples", () => {
    expect(names).toHaveLength(31);
  });

  it.each(names)(
    "%s is a block with a title, a one-line summary and its gallery link",
    async (name) => {
      const item = JSON.parse(await read(name, "item.json")) as BlockItem;
      expect(item.name).toBe(name);
      expect(item.kind).toBe("block");
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.summary).not.toContain("\n");
      expect(item.meta).toEqual({ category: "chart", preview: `/data/charts#${name}` });
      expect(await readdir(new URL(`${name}/`, blocks))).toEqual(
        expect.arrayContaining([`${name}.tsx`, "data.ts", "item.json"]),
      );
    },
  );

  it.each(names)("%s imports only the items it lists in uses", async (name) => {
    const item = JSON.parse(await read(name, "item.json")) as BlockItem;
    const code = await read(name, `${name}.tsx`);
    const imported = [...code.matchAll(/from "\.\.\/\.\.\/src\/([a-z-]+)"/g)].map((m) => m[1]);
    expect(imported.length).toBeGreaterThan(0);
    for (const used of imported) expect(item.uses, used).toContain(used);
  });

  it("keeps its sample money in dollars and rupees", async () => {
    const data = await Promise.all(names.map((name) => read(name, "data.ts")));
    const code = await Promise.all(names.map((name) => read(name, `${name}.tsx`)));
    const all = [...data, ...code].join("\n");
    expect(all).toContain("$");
    expect(all).toContain("₹");
  });
});
