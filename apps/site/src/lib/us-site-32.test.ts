import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkContent } from "../../scripts/check-content";
import {
  checkDocs,
  docsUrlFromFile,
  findSiteLinks,
  pageGateFromFrontmatter,
} from "./content-check";
import { isPageBuilt, siteEnvironmentFromEnv } from "./release";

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
  });
});
