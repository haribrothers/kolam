import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { afterAll, describe, expect, it } from "vitest";
import { blockRedirects } from "./block-redirects.ts";
import { blockCategories, blockNav, blockSection, galleryBlocks } from "./blocks.ts";
import type { RegistryItem } from "./registry-items.ts";
import { searchDocuments, searchEntries } from "./search-index.ts";

const folder = await mkdtemp(path.join(tmpdir(), "kolam-blocks-"));
await writeFile(path.join(folder, "block.tsx"), "export const Block = () => null;\n");
afterAll(() => rm(folder, { recursive: true, force: true }));

type Status = "internal" | "preview" | "stable";

/** The index of a registry with these blocks, built as production's is or as staging's is. */
async function index(
  statuses: { hero: Status; calendar: Status; kanban: Status },
  staging: boolean,
): Promise<RegistryItem[]> {
  const block = (name: string, status: Status, category: string, group: string) => ({
    name,
    kind: "block" as const,
    version: status === "stable" ? "1.0.0" : "0.1.0",
    title: name,
    summary: `${name}.`,
    status,
    files: ["block.tsx"],
    meta: { category, group, preview: `/preview/${name}` },
  });
  const built = await buildRegistry(
    {
      name: "test",
      items: [
        block("hero-01", statuses.hero, "marketing", "hero-sections"),
        block("calendar-01", statuses.calendar, "application", "calendars"),
        block("calendar-02", statuses.calendar, "application", "calendars"),
        block("kanban-01", statuses.kanban, "application", "kanban-boards"),
      ],
    },
    { root: folder, staging },
  );
  return built.index.items as RegistryItem[];
}

const labels = (items: RegistryItem[]) =>
  blockNav(blockCategories(galleryBlocks(items))).map((group) =>
    group.links.map((link) => `${link.label} ${link.count}`),
  );

describe("US-BLK-04 Hide blocks of kits that have not shipped", () => {
  const before = { hero: "stable", calendar: "internal", kanban: "internal" } as const;

  it("lists no category of internal blocks in production, and counts none of them", async () => {
    const items = await index(before, false);
    expect(labels(items)).toEqual([["All blocks 1", "Marketing 1"], ["Hero sections 1"]]);
    const categories = blockCategories(galleryBlocks(items));
    expect(blockSection(categories, "calendars")).toBeUndefined();
    expect(blockSection(categories, "application")).toBeUndefined();
    expect(blockRedirects(items).map((entry) => entry.source)).toEqual(["/blocks/hero-01"]);
  });

  it("lists a kit's categories with their counts once its items are preview", async () => {
    const items = await index({ ...before, calendar: "preview", kanban: "preview" }, false);
    expect(labels(items)).toEqual([
      ["All blocks 4", "Marketing 1", "Application 3"],
      ["Hero sections 1"],
      ["Calendars 2", "Kanban boards 1"],
    ]);
    const [, calendars] = blockCategories(galleryBlocks(items));
    expect(calendars?.status).toBe("preview");
  });

  it("lists internal blocks on staging, marked internal", async () => {
    const categories = blockCategories(galleryBlocks(await index(before, true)));
    expect(categories.map((category) => `${category.label} ${category.status}`)).toEqual([
      "Hero sections stable",
      "Calendars internal",
      "Kanban boards internal",
    ]);
  });

  it("gives a block's ⌘K result its status, until the block is stable", async () => {
    const found = async (calendar: Status, environment: "staging" | "production") => {
      const items = await index({ ...before, calendar }, environment === "staging");
      const documents = searchDocuments({
        docs: [],
        items,
        environment,
        phaseContext: { shippedPhase: environment === "staging" ? 1 : 4 },
      });
      return searchEntries(documents).map(({ url, status }) => `${url} ${status}`);
    };
    expect(await found("internal", "staging")).toEqual([
      "/blocks/calendars/calendar-01 internal",
      "/blocks/calendars/calendar-02 internal",
      "/blocks/hero-sections/hero-01 undefined",
      "/blocks/kanban-boards/kanban-01 internal",
    ]);
    expect(await found("internal", "production")).toEqual([
      "/blocks/hero-sections/hero-01 undefined",
    ]);
    expect(await found("preview", "production")).toEqual([
      "/blocks/calendars/calendar-01 preview",
      "/blocks/calendars/calendar-02 preview",
      "/blocks/hero-sections/hero-01 undefined",
    ]);
  });

  it("reads the registry alone: no flag or phase decides what the gallery lists", async () => {
    for (const file of ["blocks.ts", "../app/(site)/blocks/page.tsx"]) {
      const source = await readFile(fileURLToPath(new URL(file, import.meta.url)), "utf8");
      expect(source, file).not.toMatch(/flags|phaseContext|siteEnvironment/);
    }
  });
});
