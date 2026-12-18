import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { headerNav, sectionTabs } from "./site-nav";

const pages = path.resolve(import.meta.dirname, "../app/(site)");

/** The home page, which has its own layout. */
const homePage = "page.tsx";

/**
 * Folders whose pages aren't top-level pages: the documentation, the legal pages and the pages of
 * one preset, effect, background or interaction, which use the documentation layout with its sidebars, and the old
 * playground's redirect.
 */
const notTopLevel = [
  "(components)",
  "docs",
  "legal",
  "effects/[name]",
  "backgrounds/[name]",
  "interactions/[name]",
  "motion/[preset]",
  "motion/playground",
];

function pageFiles(folder: string, prefix = ""): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const relative = `${prefix}${entry.name}`;
    if (entry.isDirectory()) return pageFiles(path.join(folder, entry.name), `${relative}/`);
    return entry.name === "page.tsx" ? [relative] : [];
  });
}

const topLevel = pageFiles(pages).filter(
  (file) => file !== homePage && !notTopLevel.some((folder) => file.startsWith(`${folder}/`)),
);

describe("US-SITE-07: every top-level page uses the shared page layout (D-196)", () => {
  it("finds the top-level pages", () => {
    expect(topLevel).toEqual(
      expect.arrayContaining([
        "avatars/page.tsx",
        "backgrounds/page.tsx",
        "blocks/[category]/[name]/page.tsx",
        "blocks/[category]/page.tsx",
        "blocks/page.tsx",
        "changelog/page.tsx",
        "effects/page.tsx",
        "icons/page.tsx",
        "illustrations/page.tsx",
        "interactions/page.tsx",
        "looks/page.tsx",
        "motion/page.tsx",
        "roadmap/page.tsx",
        "showcase/page.tsx",
        "themes/page.tsx",
        "type/page.tsx",
      ]),
    );
  });

  it.each(topLevel)("%s renders SitePage and no page frame of its own", (file) => {
    const source = readFileSync(path.join(pages, file), "utf8");
    expect(source).toContain('from "@/components/site-pages/site-page"');
    expect(source).toContain("<SitePage");
    expect(source).not.toMatch(/<main\b|<PageHeading\b|<h1\b/);
  });

  it("gives every page of a group its address, so the section tabs mark it", () => {
    const grouped = headerNav(undefined, "staging").flatMap((item) =>
      item.kind === "menu" ? item.pages : [],
    );
    for (const page of grouped) {
      const file = topLevel.find((entry) => entry === `${page.href.slice(1)}/page.tsx`);
      if (!file) continue;
      const source = readFileSync(path.join(pages, file), "utf8");
      expect(source, file).toMatch(new RegExp(`current=(\\{[a-zA-Z]+PageUrl\\}|"${page.href}")`));
      expect(sectionTabs(page.href, undefined, "staging")?.pages.map((tab) => tab.href)).toContain(
        page.href,
      );
    }
  });

  it("uses the wide width only on Looks, Type and the block gallery", () => {
    for (const file of topLevel) {
      const source = readFileSync(path.join(pages, file), "utf8");
      expect(/<SitePage[^>]*\swide\b/s.test(source), file).toBe(
        file === "looks/page.tsx" || file === "type/page.tsx" || file.startsWith("blocks/"),
      );
    }
  });
});
