import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkContent } from "../../scripts/check-content";
import { indexEntries } from "./components/index-model";
import {
  checkDocs,
  docsPublicPages,
  docsUrlFromFile,
  findPathLinks,
  findSiteLinks,
  pageGateFromFrontmatter,
} from "./content-check";
import { isPageBuilt, siteEnvironmentFromEnv } from "./release";
import { heldBackSections } from "./site-nav";
import { galleryThemes, type ThemeRecord } from "./themes";

const page = (relativePath: string, release: string, body = "", extra = "") => ({
  file: `content/docs/${relativePath}`,
  relativePath,
  source: `---\ntitle: ${relativePath}\nrelease: ${release}\n${extra}---\n\n${body}\n`,
});

describe("US-SITE-32 Preview badges and unreleased pages", () => {
  it("builds internal pages only on staging", () => {
    expect(isPageBuilt({ release: "internal" }, "staging")).toBe(true);
    expect(isPageBuilt({ release: "internal" }, "production")).toBe(false);
    expect(isPageBuilt({ release: "preview" }, "production")).toBe(true);
    expect(isPageBuilt({ release: "stable" }, "production")).toBe(true);
  });

  it("leaves a page for a later phase out of production until that phase ships", () => {
    expect(isPageBuilt({ release: "stable", phase: 10 }, "production", { shippedPhase: 9 })).toBe(
      false,
    );
    expect(isPageBuilt({ release: "stable", phase: 10 }, "production", { shippedPhase: 10 })).toBe(
      true,
    );
    expect(isPageBuilt({ release: "stable", phase: 10 }, "staging", { shippedPhase: 1 })).toBe(
      true,
    );
  });

  it("reads release and phase from frontmatter, stable by default", () => {
    expect(pageGateFromFrontmatter({})).toEqual({ release: "stable", phase: undefined });
    expect(pageGateFromFrontmatter({ release: "internal", phase: "10" })).toEqual({
      release: "internal",
      phase: 10,
    });
    expect(() => pageGateFromFrontmatter({ release: "beta" })).toThrow(/release/);
    expect(() => pageGateFromFrontmatter({ phase: "13" })).toThrow(/phase/);
  });

  it("builds staging unless the build says production", () => {
    expect(siteEnvironmentFromEnv({})).toBe("staging");
    expect(siteEnvironmentFromEnv({ KOLAM_SITE_ENV: "production" })).toBe("production");
    expect(() => siteEnvironmentFromEnv({ KOLAM_SITE_ENV: "prod" })).toThrow(/KOLAM_SITE_ENV/);
  });

  it("maps content files to their docs URLs and finds links between pages", () => {
    expect(docsUrlFromFile("index.mdx")).toBe("/docs");
    expect(docsUrlFromFile("installation.mdx")).toBe("/docs/installation");
    expect(docsUrlFromFile("cli/index.mdx")).toBe("/docs/cli");
    expect(docsUrlFromFile("cli/init.mdx")).toBe("/docs/cli/init");
    expect(
      findSiteLinks(
        'See [CLI](/docs/cli#flags) and\n<Card href="/docs/ai-mcp/" />, not [x](/blocks).',
      ),
    ).toEqual([
      { line: 1, href: "/docs/cli" },
      { line: 2, href: "/docs/ai-mcp" },
    ]);
  });

  it("fails a production build on a link to an internal page, naming the page and the link", () => {
    const pages = [
      page("index.mdx", "stable", "Start with [the CLI](/docs/cli)."),
      page("cli.mdx", "internal"),
    ];
    const production = checkDocs(pages, [], { environment: "production" });
    expect(production.errors).toEqual([
      "content/docs/index.mdx:6 links to /docs/cli, which isn't public (release: internal)",
    ]);
    expect(checkDocs(pages, [], { environment: "staging" }).errors).toEqual([]);
  });

  it("doesn't check links on pages production leaves out", () => {
    const pages = [page("index.mdx", "internal", "[CLI](/docs/cli)"), page("cli.mdx", "internal")];
    expect(checkDocs(pages, [], { environment: "production" }).errors).toEqual([]);
  });

  it("fails production and warns on staging about links to pages that don't exist", () => {
    const pages = [page("index.mdx", "stable", "[Gone](/docs/gone)")];
    const meta = [{ file: "content/docs/meta.json", source: '{"pages":["[All](/docs/all)"]}' }];
    expect(checkDocs(pages, meta, { environment: "production" }).errors).toHaveLength(2);
    const staging = checkDocs(pages, meta, { environment: "staging" });
    expect(staging.errors).toEqual([]);
    expect(staging.warnings).toHaveLength(2);
  });

  it("counts docs pages served by app routes as public pages", () => {
    const pages = [page("index.mdx", "stable", "[All components](/docs/components)")];
    const result = checkDocs(pages, [], {
      environment: "production",
      routeUrls: ["/docs/components"],
    });
    expect(result.errors).toEqual([]);
  });

  it("fails on a bad release value whatever the build", () => {
    const result = checkDocs([page("index.mdx", "beta")], [], { environment: "staging" });
    expect(result.errors[0]).toMatch(/content\/docs\/index\.mdx: "release" must be/);
  });

  it("leaves internal themes out of the production gallery and marks preview themes", () => {
    const theme = (name: string, status: ThemeRecord["status"]): ThemeRecord => ({
      name,
      title: name,
      status,
      modes: "light+dark",
      tokens: { light: {}, dark: {} },
    });
    const themes = [
      theme("kolam", "stable"),
      theme("peacock", "preview"),
      theme("monsoon", "internal"),
      theme("retired", "deprecated"),
    ];
    const production = galleryThemes({ themes, environment: "production" });
    expect(production.map((item) => [item.id, item.preview])).toEqual([
      ["kolam", false],
      ["peacock", true],
    ]);
    const staging = galleryThemes({ themes, environment: "staging" });
    expect(staging.map((item) => item.id)).toEqual(["kolam", "peacock", "monsoon"]);
  });

  it("marks a preview component's card on the component index", () => {
    const doc = (name: string, status: string) => ({
      name,
      title: name,
      category: "layout",
      keywords: [],
      primitives: ["base-ui", "radix"],
      status,
    });
    const entries = indexEntries([doc("card", "stable"), doc("table", "preview")]);
    expect(entries.map((entry) => [entry.name, entry.preview])).toEqual([
      ["card", false],
      ["table", true],
    ]);
  });

  it("finds every link to a path of the site in the changelog and the roadmap", () => {
    expect(
      findPathLinks(
        'text: See [AI & MCP](/docs/ai-mcp#tools) and https://kolamui.com/docs.\n{ "href": "/studio/" }',
      ),
    ).toEqual([
      { line: 1, href: "/docs/ai-mcp" },
      { line: 2, href: "/studio" },
    ]);
  });

  it("knows which docs pages and site sections a build leaves out, and why", () => {
    const pages = [
      page("index.mdx", "stable"),
      page("cli.mdx", "internal"),
      page("figma.mdx", "stable", "", "phase: 10\n"),
    ];
    const production = docsPublicPages(pages, { environment: "production" });
    expect([...production.published]).toEqual(["/docs"]);
    expect([...production.heldBack]).toEqual([
      ["/docs/cli", "release: internal"],
      ["/docs/figma", "release: stable, phase 10"],
    ]);
    expect(docsPublicPages(pages, { environment: "staging" }).heldBack.size).toBe(0);
    expect([...heldBackSections({ shippedPhase: 4 })]).toEqual([
      ["/studio", "ships in phase 5"],
      ["/pricing", "ships in phase 6"],
      ["/marketplace", "ships in phase 11"],
    ]);
    expect(heldBackSections({ shippedPhase: 12 }).size).toBe(0);
    // Production holds the data, motion, effects, looks, type and icon pages back until phase 3,
    // in header order; staging shows them.
    expect([...heldBackSections({ shippedPhase: 2 }, "production")].slice(0, 10)).toEqual([
      ["/data/tables", "ships in phase 3"],
      ["/data/charts", "ships in phase 3"],
      ["/motion", "ships in phase 3"],
      ["/effects", "ships in phase 3"],
      ["/backgrounds", "ships in phase 3"],
      ["/interactions", "ships in phase 3"],
      ["/looks", "ships in phase 3"],
      ["/type", "ships in phase 3"],
      ["/icons", "ships in phase 3"],
      ["/illustrations", "ships in phase 3"],
    ]);
    expect(heldBackSections({ shippedPhase: 2 }, "production").get("/motion/playground")).toBe(
      "ships in phase 3",
    );
    const staging = heldBackSections({ shippedPhase: 2 }, "staging");
    expect(heldBackSections({ shippedPhase: 2 }, "production").get("/avatars")).toBe(
      "ships in phase 3",
    );
    for (const path of [
      "/motion",
      "/motion/playground",
      "/effects",
      "/backgrounds",
      "/interactions",
      "/icons",
      "/illustrations",
      "/blocks",
      "/templates",
    ]) {
      expect(staging.has(path)).toBe(false);
    }
    expect(heldBackSections({ shippedPhase: 2 }, "production").get("/blocks")).toBe(
      "ships in phase 4",
    );
    expect(heldBackSections({ shippedPhase: 2 }, "production").get("/templates")).toBe(
      "ships in phase 4",
    );
  });

  describe("the build check over a content folder", () => {
    let root: string;
    afterEach(async () => {
      await rm(root, { recursive: true, force: true });
    });

    it("passes on staging and fails on production with the page and the link", async () => {
      root = await mkdtemp(path.join(tmpdir(), "kolam-content-"));
      await mkdir(path.join(root, "content/docs"), { recursive: true });
      await mkdir(path.join(root, "src/app/(site)/docs/components"), { recursive: true });
      await writeFile(path.join(root, "src/app/(site)/docs/components/page.tsx"), "");
      await writeFile(
        path.join(root, "content/docs/index.mdx"),
        "---\ntitle: Introduction\nrelease: preview\n---\n\n[Secret](/docs/secret) [All](/docs/components)\n",
      );
      await writeFile(
        path.join(root, "content/docs/secret.mdx"),
        "---\ntitle: Secret\nrelease: internal\n---\n",
      );
      expect((await checkContent(root, "staging")).errors).toEqual([]);
      expect((await checkContent(root, "production")).errors).toEqual([
        "content/docs/index.mdx:6 links to /docs/secret, which isn't public (release: internal)",
      ]);
    });

    it("fails production on a link from the changelog or the roadmap to an internal page", async () => {
      root = await mkdtemp(path.join(tmpdir(), "kolam-content-"));
      await mkdir(path.join(root, "content/docs"), { recursive: true });
      await mkdir(path.join(root, "content/changelog"), { recursive: true });
      await mkdir(path.join(root, "src/app/(site)/themes"), { recursive: true });
      await mkdir(path.join(root, "src/app/(site)/studio"), { recursive: true });
      await mkdir(path.join(root, "src/app/system/sheet"), { recursive: true });
      await writeFile(path.join(root, "src/app/(site)/themes/page.tsx"), "");
      await writeFile(path.join(root, "src/app/(site)/studio/page.tsx"), "");
      await writeFile(path.join(root, "src/app/system/sheet/page.tsx"), "");
      await writeFile(
        path.join(root, "content/docs/secret.mdx"),
        "---\ntitle: Secret\nrelease: internal\n---\n",
      );
      await writeFile(
        path.join(root, "content/changelog/0.1.0.mdx"),
        [
          "---",
          "version: 0.1.0",
          "entries:",
          "  - type: new",
          "    area: cli",
          "    text: See [the secret](/docs/secret) and [themes](/themes).",
          "---",
          "",
        ].join("\n"),
      );
      await writeFile(
        path.join(root, "content/roadmap.json"),
        JSON.stringify(
          {
            items: [
              { title: "Theme editor", area: "Studio", column: "next", href: "/studio" },
              { title: "Sheet", area: "Docs", column: "now", href: "/system/sheet" },
            ],
          },
          null,
          2,
        ),
      );
      const production = await checkContent(root, "production");
      expect(production.errors).toEqual([
        "content/changelog/0.1.0.mdx:6 links to /docs/secret, which isn't public (release: internal)",
        "content/roadmap.json:7 links to /studio, which isn't public (ships in phase 5)",
        "content/roadmap.json:13 links to /system/sheet, which doesn't exist",
      ]);
      // Staging publishes internal pages, but a section whose phase hasn't shipped stays closed.
      const staging = await checkContent(root, "staging");
      expect(staging.errors).toEqual([
        "content/roadmap.json:7 links to /studio, which isn't public (ships in phase 5)",
      ]);
      expect(staging.warnings).toEqual([
        "content/roadmap.json:13 links to /system/sheet, which doesn't exist",
      ]);
      expect((await checkContent(root, "staging", { KOLAM_SHIPPED_PHASE: "5" })).errors).toEqual(
        [],
      );
    });
  });
});
