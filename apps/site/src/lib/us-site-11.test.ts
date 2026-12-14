import { readFileSync } from "node:fs";
import type { Root } from "fumadocs-core/page-tree";
import { describe, expect, it } from "vitest";
import { breadcrumbFor, neighbours, sidebarSections } from "./page-tree";

const page = (name: string, url: string) => ({
  type: "page" as const,
  name,
  url,
  $ref: `${url}.mdx`,
});

const tree: Root = {
  name: "Docs",
  children: [
    { type: "separator", name: "Getting started" },
    page("Introduction", "/docs"),
    page("Installation", "/docs/installation"),
    page("kolam.json", "/docs/kolam-json"),
    { type: "separator", name: "Tooling" },
    {
      type: "folder",
      name: "CLI",
      index: page("CLI", "/docs/cli"),
      children: [page("kolam init", "/docs/cli/init")],
    },
    page("Merging updates", "/docs/merging-updates"),
    { type: "separator", name: "Empty" },
    { type: "separator", name: "Components" },
    page("Button", "/docs/button"),
    { type: "page", name: "All components", url: "/docs/components" },
  ],
};

describe("US-SITE-11 docs shell", () => {
  it("groups the sidebar at each separator and leaves out empty groups", () => {
    expect(sidebarSections(tree).map((section) => section.title)).toEqual([
      "Getting started",
      "Tooling",
      "Components",
    ]);
  });

  it("puts the page's sidebar group in the breadcrumb, and the folder for nested pages", () => {
    expect(breadcrumbFor(tree, "/docs/installation")).toEqual([
      { label: "Docs", href: "/docs" },
      { label: "Getting started" },
    ]);
    expect(breadcrumbFor(tree, "/docs/cli")).toEqual([
      { label: "Docs", href: "/docs" },
      { label: "Tooling" },
    ]);
    expect(breadcrumbFor(tree, "/docs/cli/init")).toEqual([
      { label: "Docs", href: "/docs" },
      { label: "Tooling" },
      { label: "CLI", href: "/docs/cli" },
    ]);
  });

  it("links the previous and next pages in sidebar order, across groups and folders", () => {
    const names = (url: string) => {
      const { previous, next } = neighbours(tree, url);
      return [previous?.name, next?.name];
    };
    expect(names("/docs/installation")).toEqual(["Introduction", "kolam.json"]);
    expect(names("/docs")).toEqual([undefined, "Installation"]);
    expect(names("/docs/kolam-json")).toEqual(["Installation", "CLI"]);
    expect(names("/docs/cli")).toEqual(["kolam.json", "kolam init"]);
    expect(names("/docs/cli/init")).toEqual(["CLI", "Merging updates"]);
    // "All components" is a link, not a docs page, so Button has no next page.
    expect(names("/docs/button")).toEqual(["Merging updates", undefined]);
  });

  it("orders the sidebar as GETTING STARTED, TOOLING and COMPONENTS list it", () => {
    const meta = JSON.parse(
      readFileSync(new URL("../../content/docs/meta.json", import.meta.url), "utf8"),
    ) as { pages: string[] };
    expect(meta.pages).toEqual([
      "---Getting started---",
      "index",
      "installation",
      "kolam-json",
      "theming",
      "looks",
      "typography",
      "dark-mode",
      "primitives",
      "motion",
      "icons",
      "---Tooling---",
      "cli",
      "merging-updates",
      "migrate-from-shadcn",
      "start-a-registry",
      "build-on-kolam",
      "publish-a-registry",
      "ai-mcp",
      "figma",
      "---Components---",
      "[All components](/docs/components)",
    ]);
  });
});
