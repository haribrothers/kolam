import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { blockRedirects } from "./block-redirects.ts";
import { blockPreviewUrl, frameColumns, previewHeight } from "./blocks.ts";

const blocks = fileURLToPath(new URL("../../../../packages/ui/blocks/", import.meta.url));
const site = fileURLToPath(new URL("../../", import.meta.url));

interface Item {
  name: string;
  kind: string;
  meta?: { category?: string; group?: string; preview?: string; thumbnail?: string };
}

const items = readdirSync(blocks).map(
  (name) => JSON.parse(readFileSync(`${blocks}${name}/item.json`, "utf8")) as Item,
);
const gallery = items.filter((item) => item.meta?.preview === blockPreviewUrl(item.name));

describe("US-BLK-05 Show a category page of live block frames", () => {
  it("gives every block a place: the gallery or one of the data galleries", () => {
    const elsewhere = items.filter((item) => !gallery.includes(item));
    expect(gallery.length).toBeGreaterThan(0);
    for (const item of elsewhere) {
      expect(item.meta?.preview, item.name).toMatch(/^\/data\/(tables|charts)#/);
    }
  });

  it("can render every gallery block on its own and draws a wireframe of it", () => {
    const views = readFileSync(`${site}src/components/blocks/block-views.tsx`, "utf8");
    for (const { name, meta } of gallery) {
      expect(views, name).toContain(`"${name}": {`);
      const file = `${site}public${meta?.thumbnail}`;
      expect(existsSync(file), file).toBe(true);
      const wireframe = readFileSync(file, "utf8");
      expect(wireframe, name).toContain('id="thumbnail"');
      // Its colours are tokens, so it follows light and dark mode.
      const colours = [...wireframe.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]);
      expect(
        colours.filter((colour) => colour !== "none" && !colour?.startsWith("var(--")),
        name,
      ).toEqual([]);
    }
  });

  it("leads an address without a category to the block's page or its gallery card", () => {
    const redirects = new Map(
      blockRedirects(items).map((entry) => [entry.source, entry.destination]),
    );
    expect(redirects.size).toBe(items.length);
    expect(redirects.get("/blocks/hero-02")).toBe("/blocks/hero-sections/hero-02");
    expect(redirects.get("/blocks/data-table-01")).toBe("/blocks/data-tables/data-table-01");
    expect(redirects.get("/blocks/table-basic")).toBe("/data/tables#table-basic");
  });

  it("shows the sign-in forms two to a row, the empty states three, and the others one", () => {
    const columns = new Map(
      gallery.map(({ meta }) => [meta?.group, frameColumns(meta?.group ?? "")]),
    );
    expect([...columns].filter(([, count]) => count > 1).sort()).toEqual([
      ["authentication", 2],
      ["empty-error-states", 3],
    ]);
    expect(columns.get("dashboard-shells")).toBe(1);
  });

  it("takes a preview's height only from a message of that block, and only a sane one", () => {
    const message = { type: "kolam:preview-size", item: "hero-01", height: 640.4 };
    expect(previewHeight(message, "hero-01")).toBe(641);
    expect(previewHeight(message, "hero-02")).toBeUndefined();
    expect(previewHeight({ ...message, height: 1e9 }, "hero-01")).toBeUndefined();
    expect(previewHeight({ ...message, height: "640" }, "hero-01")).toBeUndefined();
    expect(previewHeight({ ...message, type: "other" }, "hero-01")).toBeUndefined();
    expect(previewHeight(null, "hero-01")).toBeUndefined();
  });
});
