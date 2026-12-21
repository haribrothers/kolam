import { gzipSync } from "node:zlib";
import { iconKeywords, iconNames, type KolamIconName } from "@kolamui/icons/data";
import { curatedFonts, fontPairings, tokens } from "@kolamui/tokens";
import { createSearchAPI } from "fumadocs-core/search/server";
import { describe, expect, it } from "vitest";
import type { RegistryItem } from "./registry-items";
import { groupResults, isExactMatch, type ScopeId, searchParams } from "./search";
import {
  oramaIndexes,
  searchDocuments,
  searchEntries,
  searchIndexBudget,
  searchIndexOptions,
} from "./search-index";
import type { SearchFontInfo, SiteSearchSources } from "./search-sources";
import { searchablePages } from "./site-nav";
import { curatedTypeFont } from "./type-page";

const item = (
  name: string,
  title: string,
  kind: "component" | "block",
  category = "inputs-forms",
) =>
  ({
    name,
    title,
    kind,
    version: "1.0.0",
    status: "stable",
    pro: false,
    meta: { category },
  }) as RegistryItem;

const items: RegistryItem[] = [
  item("calendar", "Calendar", "component", "data-display"),
  item("date-picker", "Date picker", "component"),
  item("glass-refraction", "Glass refraction", "component", "effects"),
  item("button", "Button", "component"),
];

const fonts: SearchFontInfo[] = curatedFonts.map((font) => {
  const type = curatedTypeFont(font);
  return {
    id: font.id,
    family: font.family,
    cssFamily: type.cssFamily,
    category: type.category,
    scripts: font.scripts,
    note: font.note,
  };
});
const find = (id: string) => fonts.find((font) => font.id === id) as SearchFontInfo;

/** Every site-wide kind, from the real tokens and icons, as a staging build publishes them. */
const site: SiteSearchSources = {
  pages: searchablePages({ shippedPhase: 3 }, "staging"),
  examples: [
    {
      name: "chart-area-interactive",
      title: "Interactive area chart",
      gallery: "charts",
      section: "Area",
      visual: "area",
    },
    {
      name: "chart-line-interactive",
      title: "Interactive line chart",
      gallery: "charts",
      section: "Line",
      visual: "line",
    },
    {
      name: "table-basic",
      title: "Basic table",
      gallery: "tables",
      section: "Basics",
      visual: "table",
    },
  ],
  icons: iconNames.map((name) => ({ name, keywords: iconKeywords[name as KolamIconName] ?? [] })),
  themes: tokens.themes.builtIn.map((theme) => ({
    id: theme.id,
    name: theme.name,
    description: theme.description ?? "",
    swatch: ["#FFFFFF", "#000000", "#E0502A"] as const,
  })),
  looks: tokens.looks.items.map((look) => ({
    id: look.id,
    name: look.name,
    summary: look.summary,
  })),
  fonts,
  pairings: fontPairings.map((pairing) => ({
    id: pairing.id,
    name: pairing.name,
    fonts: [find(pairing.heading), find(pairing.body), find(pairing.code)] as const,
  })),
};

const docs = [
  {
    url: "/docs/looks",
    title: "Looks",
    breadcrumb: ["Docs", "Styling"],
    headings: [],
    sections: [
      { title: "Glass in detail", hash: "#glass-in-detail" },
      { title: "Setting a look", hash: "#setting-a-look" },
    ],
  },
];

const documents = searchDocuments({ docs, items, site, phaseContext: { shippedPhase: 3 } });
const api = createSearchAPI("simple", {
  indexes: oramaIndexes(documents),
  search: searchParams,
  ...searchIndexOptions,
});
const entries = new Map(searchEntries(documents).map((entry) => [entry.url, entry]));

async function search(query: string, scope: ScopeId = "all") {
  const found = await api.search(query);
  return groupResults(
    found.map((result) => result.url),
    entries,
    { scope, query },
  );
}

const headings = (sections: Awaited<ReturnType<typeof search>>) =>
  sections.map((section) => section.heading);

describe("US-SITE-35 Find pages, examples, icons and styling in search", () => {
  it("keeps the fixed group order when no title is exactly the query, or when several are", async () => {
    // "calendar" is both a component and an icon: the fixed order decides.
    expect(headings(await search("calendar"))).toEqual(["Components", "Icons"]);
  });

  it("lifts the group whose title is exactly the query to the top", async () => {
    const inter = await search("inter");
    expect(headings(inter)[0]).toBe("Styling");
    expect(inter[0]?.entries[0]?.title).toBe("Inter");
    expect(headings(inter)).toContain("Examples");
    // The pairings that use Inter come with it.
    expect(inter[0]?.entries.map((entry) => entry.title)).toContain("Editorial");

    const glass = await search("glass");
    expect(headings(glass).slice(0, 2)).toEqual(["Styling", "Components"]);
    expect(glass[0]?.entries[0]).toMatchObject({ title: "Glass", kind: "look" });
    expect(isExactMatch({ url: "", title: " Glass ", group: "styling", path: "" }, "glass")).toBe(
      true,
    );
  });

  it("lists header pages only when a title or alias matches, at most two", async () => {
    const type = await search("type");
    expect(type[0]).toMatchObject({ heading: "Pages" });
    expect(type[0]?.entries.map((entry) => entry.title)).toEqual(["Type"]);
    expect(type[0]?.entries[0]).toMatchObject({
      url: "/type",
      visual: "pencil",
      path: "Pages / Styling",
    });
    expect((await search("colours"))[0]?.entries[0]?.title).toBe("Themes");
    // A loose match in a page's description doesn't make it a result.
    expect(headings(await search("enter"))).not.toContain("Pages");
    // A build that hasn't shipped a page has no entry for it.
    expect(searchablePages({ shippedPhase: 2 }, "production").map((page) => page.label)).toEqual([
      "Themes",
    ]);
  });

  it("opens examples at their card, with the gallery and group as the path", () => {
    expect(entries.get("/data/charts#chart-area-interactive")).toMatchObject({
      group: "examples",
      path: "Charts / Area",
      visual: "area",
    });
    expect(entries.get("/data/tables#table-basic")).toMatchObject({
      path: "Tables / Basics",
      visual: "table",
    });
  });

  it("finds Kolam icons by name and keyword, three under All", async () => {
    const arrows = await search("arrow");
    const icons = arrows.find((section) => section.group === "icons");
    expect(icons?.entries).toHaveLength(3);
    expect(icons?.count).toBeGreaterThanOrEqual(4);
    expect(entries.get("/icons?icon=calendar")?.path).toMatch(/^Icons \/ Kolam · also /);
    // A keyword finds the icon too.
    const trash = iconKeywords.trash[0] ?? "";
    expect(
      (await search(trash)).flatMap((section) => section.entries.map((e) => e.title)),
    ).toContain("trash");
  });

  it("names each styling row's kind on its second line and opens its page with it applied", () => {
    expect(entries.get("/themes?theme=peacock")).toMatchObject({
      kind: "theme",
      path: expect.stringMatching(/^Themes · /),
    });
    expect(entries.get("/looks?look=glass")).toMatchObject({
      kind: "look",
      path: expect.stringMatching(/^Looks · /),
    });
    expect(entries.get("/type?font=inter")?.path).toBe("Fonts / Sans · Latin, Cyrillic, Greek");
    expect(entries.get("/type?pairing=editorial")?.path).toBe(
      "Pairings · Fraunces, Inter, JetBrains Mono",
    );
  });

  it("makes each docs heading a result of its own, opening the page at it", async () => {
    const glass = await search("glass");
    const docsGroup = glass.find((section) => section.group === "docs");
    expect(docsGroup?.entries[0]).toMatchObject({
      title: "Looks › Glass in detail",
      url: "/docs/looks#glass-in-detail",
      path: "Docs / Styling",
    });
    // The page's own title doesn't pull in every heading under it.
    const looks = await search("looks");
    const docsRows = looks.find((section) => section.group === "docs")?.entries ?? [];
    expect(docsRows[0]?.title).toBe("Looks");
    expect(docsRows.map((entry) => entry.title)).not.toContain("Looks › Glass in detail");
  });

  it("shows at most five rows a group under All, and every match in a scope", async () => {
    const sans = await search("sans");
    expect(sans.find((section) => section.group === "styling")?.entries.length).toBe(5);
    const scoped = await search("sans", "fonts");
    expect(scoped).toHaveLength(1);
    expect(scoped[0]?.entries.length).toBeGreaterThan(5);
  });

  it("keeps the new kinds well inside the index budget", async () => {
    const siteOnly = searchDocuments({ docs: [], items: [], site });
    const index = createSearchAPI("simple", {
      indexes: oramaIndexes(siteOnly),
      search: searchParams,
      ...searchIndexOptions,
    });
    const body = await (await index.staticGET()).text();
    // The whole index may be 80 KB gzipped; the new kinds take well under half of it.
    expect(gzipSync(body, { level: 9 }).length).toBeLessThan(searchIndexBudget / 2);
    // Only the searched fields are indexed; the address rides along with each result.
    const saved = JSON.parse(body) as {
      index: { indexes: Record<string, unknown> };
      docs: { docs: Record<string, { url?: string }> };
    };
    expect(Object.keys(saved.index.indexes).sort()).toEqual(["content", "keywords", "title"]);
    expect(Object.values(saved.docs.docs).every((doc) => doc.url?.startsWith("/"))).toBe(true);
  });
});
