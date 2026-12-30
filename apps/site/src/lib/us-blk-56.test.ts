import { describe, expect, it } from "vitest";
import type { RegistryItem } from "./registry-items.ts";
import { headerNav, heldBackSections, sectionTabs } from "./site-nav.ts";
import { isBehind, startersBehind } from "./starter-mirrors.ts";
import {
  filterTemplates,
  galleryTemplates,
  templateChips,
  templateFilter,
  templatesPageUrl,
} from "./templates.ts";

const item = (name: string, category: string | undefined, more = {}) =>
  ({
    name,
    kind: "template",
    title: name,
    version: "0.1.0",
    status: "stable",
    meta: { category, stack: ["Next.js"] },
    ...more,
  }) as unknown as RegistryItem;

// What the production index holds while the later kits are internal: they aren't in it.
const production = [
  item("store", "commerce"),
  item("landing", "marketing"),
  item("dashboard", "dashboards"),
  item("agent-chat", "communication", { status: "preview" }),
  item("hero-01", "marketing", { kind: "block" }),
];
const ids = (items: RegistryItem[]) => galleryTemplates(items).map((card) => card.id);

describe("US-BLK-52 Browse and filter templates", () => {
  it("lists the templates of the registry by category, and nothing of another kind", () => {
    expect(ids(production)).toEqual(["dashboard", "store", "agent-chat", "landing"]);
  });

  it("shows one category's templates, and reads the category from the address", () => {
    const cards = galleryTemplates(production);
    expect(filterTemplates(cards, templateFilter("commerce")).map((card) => card.id)).toEqual([
      "store",
    ]);
    expect(templateFilter(null)).toBe("all");
    expect(templateFilter("nothing-like-it")).toBe("all");
  });

  it("fails the build, naming the template, when it has no category", () => {
    expect(() => galleryTemplates([item("lost", undefined)])).toThrow(/lost has no meta\.category/);
  });

  it("is linked beside Blocks on staging, and in production once phase 4 ships", () => {
    expect(heldBackSections({ shippedPhase: 3 }, "staging").has(templatesPageUrl)).toBe(false);
    expect(heldBackSections({ shippedPhase: 3 }).has(templatesPageUrl)).toBe(true);
    expect(headerNav({ shippedPhase: 4 }).map((entry) => entry.label)).toContain("Patterns");
    expect(
      sectionTabs(templatesPageUrl, { shippedPhase: 4 })?.pages.map((page) => page.label),
    ).toEqual(["Blocks", "Templates"]);
  });
});

describe("US-BLK-56 Hide templates whose kits have not shipped", () => {
  it("has a chip only for a category with a template", () => {
    expect(templateChips(galleryTemplates(production)).map((chip) => chip.label)).toEqual([
      "All",
      "Dashboards",
      "Commerce",
      "Communication",
      "Marketing",
    ]);
  });

  it("shows a template's card and chip as soon as the registry holds it", () => {
    const later = [...production, item("business", "business", { status: "preview" })];
    expect(ids(production)).not.toContain("business");
    expect(ids(later)).toContain("business");
    expect(templateChips(galleryTemplates(later)).map((chip) => chip.label)).toContain("Business");
  });

  it("leaves out a deprecated template", () => {
    expect(ids([item("old", "content", { status: "deprecated" })])).toEqual([]);
  });
});

describe("US-BLK-57 Start from a starter template on GitHub", () => {
  it("keeps the starters out of the gallery and its chips until they are turned on", () => {
    expect(filterTemplates(galleryTemplates(production), "starters")).toEqual([]);
    expect(templateChips(galleryTemplates(production, true)).map((chip) => chip.label)).toContain(
      "Starters",
    );
  });

  it("puts the two starters first, with their clone commands and repositories", () => {
    const starters = filterTemplates(galleryTemplates(production, true), "starters");
    expect(starters.map((card) => card.title)).toEqual([
      "Starter · Next.js",
      "Starter · Vite + React Router",
    ]);
    expect(starters.map((card) => card.command)).toEqual([
      "git clone https://github.com/haribrothers/kolam-next-app",
      "git clone https://github.com/haribrothers/kolam-vite-app",
    ]);
  });

  it("knows a mirror that still has the release before", async () => {
    expect(isBehind("0.9.0", "0.10.0")).toBe(true);
    expect(isBehind("0.10.0", "0.10.0")).toBe(false);
    expect(isBehind("1.0.0", "0.10.0")).toBe(false);
    const read = (async (url: string) =>
      Response.json({
        kolam: url.includes("kolam-next-app") ? "0.0.1" : "99.0.0",
      })) as typeof fetch;
    expect(await startersBehind(read)).toEqual(["next-app"]);
  });

  it("says nothing about a mirror it can't read", async () => {
    const missing = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    const offline = (async () => Promise.reject(new Error("offline"))) as unknown as typeof fetch;
    expect(await startersBehind(missing)).toEqual([]);
    expect(await startersBehind(offline)).toEqual([]);
  });
});
