import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkRegistry, directoryFiles } from "@kolamui/registry";
import type { BuiltFile, RegistryItem } from "@kolamui/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeSourceProject } from "../src/kolam-items.ts";
import { writeTemplateItems } from "../src/template-items.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
const templates = path.join(uiSrc, "../templates");
const names = ["landing", "dashboard", "blog"];
let out: string;
let built: Map<string, RegistryItem>;

beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-content-"));
  const manifest = await writeSourceProject(uiSrc, path.join(out, "all"));
  const { items, problems } = await checkRegistry(manifest, directoryFiles(path.join(out, "all")), {
    staging: true,
    strictStatus: true,
    imports: true,
    only: names,
  });
  expect(problems.filter((problem) => names.includes(problem.item ?? ""))).toEqual([]);
  built = new Map(items.map((item) => [item.name, item]));
}, 60_000);
afterAll(() => rm(out, { recursive: true, force: true }));

const every = (item: RegistryItem | undefined): BuiltFile[] => [
  ...(item?.files ?? []),
  ...(item?.variants?.next?.files ?? []),
  ...(item?.variants?.vite?.files ?? []),
];

describe("the routes of each template", () => {
  it.each([
    ["landing", ["/"]],
    ["dashboard", ["/", "/settings/appearance", "/settings/:page", "/:page"]],
    ["blog", ["/", "/posts/:slug", "/work", "/talks", "/about"]],
  ])("%s has the same ones in both frameworks", (name, routes) => {
    expect(built.get(name)?.meta?.routes).toEqual(routes);
  });

  it.each(names)("%s has every import at an installed file", (name) => {
    for (const file of every(built.get(name))) {
      expect(file.content, file.path).not.toMatch(/from "\.\.\//);
    }
  });
});

describe("US-BLK-50 the blog's posts in the registry", () => {
  it("ships each MDX file once, unchanged, for both frameworks", async () => {
    const posts = (built.get("blog")?.files ?? []).filter((file) => file.target === "content");
    expect(posts.length).toBeGreaterThanOrEqual(4);
    for (const post of posts) {
      expect(post.path).toMatch(/^posts\/[a-z0-9-]+\.mdx$/);
      expect(post.content).toBe(
        await readFile(path.join(templates, "blog/content", post.path), "utf8"),
      );
    }
  });

  it("looks for them in the project's content folder", () => {
    const vite = built.get("blog")?.variants?.vite?.files ?? [];
    expect(vite.find((file) => file.path === "posts.ts")?.content).toContain(
      'import.meta.glob<PostFile>("/content/posts/*.mdx", { eager: true })',
    );
  });

  it("refuses a Vite plugin the template has no module for", async () => {
    const dir = path.join(out, "plugin");
    await cp(path.join(templates, "blog"), path.join(dir, "blog"), { recursive: true });
    const file = path.join(dir, "blog/item.json");
    const item = await readFile(file, "utf8");
    await writeFile(file, item.replace('"mdx-posts"', '"md-posts"'));
    await expect(writeTemplateItems(dir, path.join(out, "plugin-built"), {})).rejects.toThrow(
      "blog: meta.vitePlugins names md-posts, but there is no vite/components/md-posts.ts.",
    );
  });
});
