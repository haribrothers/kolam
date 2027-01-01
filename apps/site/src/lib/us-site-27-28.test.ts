import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readShowcaseEntries } from "../../scripts/content-data";
import {
  filterShowcase,
  type ShowcaseEntry,
  screenshotSize,
  showcaseCaption,
  showcaseChips,
  showcaseEntrySchema,
  showcaseLinkName,
  showcaseSubmitUrl,
} from "./showcase";
import { sampleShowcaseEntries } from "./showcase-sample";
import { footerColumns, headerNav, showcaseMinimum } from "./site-nav";

const entries: ShowcaseEntry[] = sampleShowcaseEntries.map((entry, index) => ({
  ...entry,
  image: `/showcase/sample-${index}.webp`,
}));

describe("US-SITE-27 Browse sites built with Kolam", () => {
  it("has the chips All, Marketing, Dashboards, eCommerce, AI apps and Docs", () => {
    expect(showcaseChips.map((chip) => chip.label)).toEqual([
      "All",
      "Marketing",
      "Dashboards",
      "eCommerce",
      "AI apps",
      "Docs",
    ]);
  });

  it("captions an entry with its category and theme", () => {
    expect(showcaseCaption({ category: "dashboard", theme: "Peacock" })).toBe(
      "Dashboard · Peacock theme",
    );
    expect(showcaseCaption({ category: "ai", theme: "Neel" })).toBe("AI app · Neel theme");
    expect(showcaseCaption({ category: "ecommerce", theme: "Turmeric" })).toBe(
      "eCommerce · Turmeric theme",
    );
  });

  it("names a site's link with where it opens", () => {
    expect(showcaseLinkName("Sample metrics")).toBe("Sample metrics (opens in a new tab)");
  });

  it("filters by category and leaves nothing for a category with no sites", () => {
    expect(filterShowcase(entries, "all")).toHaveLength(6);
    expect(filterShowcase(entries, "marketing").map((entry) => entry.name)).toEqual([
      "Sample launch page",
      "Sample studio site",
    ]);
    const withoutDocs = entries.filter((entry) => entry.category !== "docs");
    expect(filterShowcase(withoutDocs, "docs")).toEqual([]);
    // The chip stays, so the empty state can offer the submission form.
    expect(showcaseChips.some((chip) => chip.id === "docs")).toBe(true);
  });

  it("reserves every screenshot's space at 16:10", () => {
    expect(screenshotSize).toEqual({ width: 1280, height: 800 });
    expect(screenshotSize.width / screenshotSize.height).toBe(16 / 10);
  });

  it("accepts only https sites and screenshots stored with the site or served over https", () => {
    const [first] = entries;
    expect(showcaseEntrySchema.safeParse(first).success).toBe(true);
    for (const bad of [
      { ...first, url: "http://metrics.example" },
      { ...first, url: "javascript:alert(1)" },
      { ...first, category: "games" },
      { ...first, image: "../secrets.png" },
      { ...first, image: "http://cdn.example/a.png" },
      { ...first, name: " " },
      { ...first, theme: undefined },
    ]) {
      expect(showcaseEntrySchema.safeParse(bad).success).toBe(false);
    }
  });

  it("keeps the page out of the navigation until six entries are approved", () => {
    expect(showcaseMinimum).toBe(6);
    const community = (count: number) =>
      footerColumns({ shippedPhase: 2 }, count)
        .find((column) => column.title === "Community")
        ?.links.map((link) => link.label);
    expect(community(5)).not.toContain("Showcase");
    expect(community(6)).toContain("Showcase");
    expect(headerNav({ shippedPhase: 12 }).map((link) => link.label)).not.toContain("Showcase");
  });
});

describe("US-SITE-28 Submit a site for the showcase", () => {
  let root: string | undefined;
  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true });
    root = undefined;
  });

  const site = async (files: Record<string, string>) => {
    root = await mkdtemp(path.join(tmpdir(), "kolam-showcase-"));
    for (const [file, text] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await writeFile(path.join(root, file), text);
    }
    return root;
  };

  it("opens the showcase issue form on GitHub", () => {
    expect(showcaseSubmitUrl).toBe(
      "https://github.com/haribrothers/kolam/issues/new?template=showcase.yml",
    );
  });

  it("asks for a name, a URL, a category, a theme and a screenshot", async () => {
    const template = await readFile(
      new URL("../../../../.github/ISSUE_TEMPLATE/showcase.yml", import.meta.url),
      "utf8",
    );
    const ids = [...template.matchAll(/^ {4}id: (\w+)$/gm)].map((match) => match[1]);
    expect(ids).toEqual(["name", "url", "category", "theme", "screenshot", "confirm"]);
    for (const option of ["Marketing", "Dashboard", "eCommerce", "AI app", "Docs"]) {
      expect(template).toContain(`        - ${option}\n`);
    }
    // Every field is required, and the form says submissions are reviewed and can be removed.
    expect(template.match(/required: true/g)?.length).toBeGreaterThanOrEqual(5);
    expect(template).toMatch(/nothing is\s+listed without review/);
    expect(template).toMatch(/removed in the next\s+deploy/);
  });

  it("lists only the entries maintainers added to the content folder, by name", async () => {
    const folder = await site({
      "content/showcase/b.json": JSON.stringify({ ...entries[1], image: "/showcase/b.webp" }),
      "content/showcase/a.json": JSON.stringify({ ...entries[0], image: "/showcase/a.webp" }),
      "content/showcase/notes.txt": "not an entry",
      "public/showcase/a.webp": "",
      "public/showcase/b.webp": "",
    });
    expect((await readShowcaseEntries(folder)).map((entry) => entry.name)).toEqual([
      "Sample launch page",
      "Sample metrics",
    ]);
  });

  it("lists nothing when no entry has been approved", async () => {
    expect(await readShowcaseEntries(await site({ "content/readme.txt": "" }))).toEqual([]);
    expect(await readShowcaseEntries(await site({ "content/showcase/notes.txt": "" }))).toEqual([]);
  });

  it("removes an entry when its file is removed", async () => {
    const folder = await site({
      "content/showcase/a.json": JSON.stringify({ ...entries[0], image: "/showcase/a.webp" }),
      "public/showcase/a.webp": "",
    });
    expect(await readShowcaseEntries(folder)).toHaveLength(1);
    await rm(path.join(folder, "content/showcase/a.json"));
    expect(await readShowcaseEntries(folder)).toEqual([]);
  });

  it("stops the build on an entry that isn't valid, naming the file", async () => {
    const invalid = await site({
      "content/showcase/bad.json": JSON.stringify({ ...entries[0], url: "http://launch.example" }),
    });
    await expect(readShowcaseEntries(invalid)).rejects.toThrow(
      /^content\/showcase\/bad\.json: url must be an https address/,
    );
    const broken = await site({ "content/showcase/broken.json": "{" });
    await expect(readShowcaseEntries(broken)).rejects.toThrow(
      /^content\/showcase\/broken\.json isn't valid JSON/,
    );
    const missing = await site({
      "content/showcase/a.json": JSON.stringify({ ...entries[0], image: "/showcase/a.webp" }),
    });
    await expect(readShowcaseEntries(missing)).rejects.toThrow(
      "content/showcase/a.json: the screenshot public/showcase/a.webp doesn't exist",
    );
  });

  it("stores no personal data: the site has no submission route", async () => {
    const { readdir } = await import("node:fs/promises");
    const api = await readdir(new URL("../app/api", import.meta.url));
    expect(api.sort()).toEqual(["search", "search-entries"]);
  });
});
