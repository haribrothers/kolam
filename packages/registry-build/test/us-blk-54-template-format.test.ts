import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkRegistry, directoryFiles } from "@kolamui/registry";
import type { BuiltFile, RegistryItem } from "@kolamui/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { linkTemplateImports } from "../src/inline-styles.ts";
import { writeSourceProject } from "../src/kolam-items.ts";
import { nextRoutes, routePaths, writeTemplateItems } from "../src/template-items.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
const templates = path.join(uiSrc, "../templates");
let out: string;
let store: RegistryItem;

beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-templates-"));
  const manifest = await writeSourceProject(uiSrc, path.join(out, "all"));
  const { items, problems } = await checkRegistry(manifest, directoryFiles(path.join(out, "all")), {
    staging: true,
    strictStatus: true,
    imports: true,
    only: ["store"],
  });
  expect(problems.filter((problem) => problem.item === "store")).toEqual([]);
  store = items.find((item) => item.name === "store") as RegistryItem;
}, 60_000);
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

const paths = (files: BuiltFile[] | undefined, target: string) =>
  (files ?? []).filter((file) => file.target === target).map((file) => file.path);

/** Copies the store into a folder of its own, changes it and builds only that. */
async function buildChanged(name: string, change: (folder: string) => Promise<void>) {
  const dir = path.join(out, name);
  await cp(path.join(templates, "store"), path.join(dir, "store"), { recursive: true });
  await change(path.join(dir, "store"));
  return writeTemplateItems(dir, path.join(out, `${name}-built`), {});
}

async function editItem(folder: string, edit: (meta: Record<string, unknown>) => void) {
  const file = path.join(folder, "item.json");
  const item = JSON.parse(await readFile(file, "utf8")) as { meta: Record<string, unknown> };
  edit(item.meta);
  await writeFile(file, JSON.stringify(item));
}

describe("US-BLK-54 the files a template ships", () => {
  it("has its App Router pages in the next variant, at the paths of their routes", () => {
    expect(store.kind).toBe("template");
    expect(paths(store.variants?.next?.files, "app")).toEqual([
      "checkout/page.tsx",
      "orders/[id]/page.tsx",
      "page.tsx",
      "products/[slug]/not-found.tsx",
      "products/[slug]/page.tsx",
    ]);
  });

  it("has route objects and their pages in the vite variant", () => {
    const files = store.variants?.vite?.files;
    expect(paths(files, "routes")).toEqual(["routes.tsx"]);
    expect(paths(files, "pages")).toEqual([
      "store/checkout.tsx",
      "store/home.tsx",
      "store/order.tsx",
      "store/product.tsx",
    ]);
    const routes = files?.find((file) => file.target === "routes")?.content ?? "";
    expect(routes).toContain('import StoreHome from "./pages/store/home";');
    expect(routes).toContain('{ path: "/products/:slug", Component: StoreProduct }');
  });

  it("has the same four routes in both, and lists them for the site", () => {
    expect(store.meta?.routes).toEqual(["/", "/products/:slug", "/checkout", "/orders/:id"]);
    expect(store.meta?.preview).toBe("/templates/store/preview");
  });

  it("keeps the parts both frameworks use once, with every import at an installed file", () => {
    expect(paths(store.files, "components")).toContain("catalog.ts");
    const all = [
      ...store.files,
      ...(store.variants?.next?.files ?? []),
      ...(store.variants?.vite?.files ?? []),
    ];
    for (const file of all) {
      expect(file.content, file.path).not.toMatch(/from "\.\.\//);
    }
    const page = store.variants?.next?.files.find((file) => file.path === "page.tsx")?.content;
    expect(page).toContain('from "@/components/templates/store/home-page";');
    expect(page).toContain('from "@/components/templates/store/store-shell";');
    const home = store.files.find((file) => file.path === "home-page.tsx")?.content;
    expect(home).toContain('from "@/components/blocks/storefront-01/storefront-01";');
    expect(home).toContain('from "./store-app";');
  });

  it("says how to start from it and add it in its Markdown", () => {
    expect(store.docs).toContain("npx kolamui init -t store");
    expect(store.docs).toContain("npx kolamui add store");
    expect(store.docs).toContain("- `/orders/:id`");
  });
});

describe("US-BLK-52 a template the gallery can't place fails the build", () => {
  it("names a template without meta.category", async () => {
    const build = buildChanged("no-category", (folder) =>
      editItem(folder, (meta) => {
        delete meta.category;
      }),
    );
    await expect(build).rejects.toThrow(
      "store has no meta.category. Use one of dashboards, business, commerce, communication, consumer, marketing, content.",
    );
  });

  it("names a template with a category the gallery doesn't have, or without a stack", async () => {
    const category = buildChanged("odd-category", (folder) =>
      editItem(folder, (meta) => {
        meta.category = "shops";
      }),
    );
    await expect(category).rejects.toThrow("store has an unknown meta.category, shops.");
    const stack = buildChanged("no-stack", (folder) =>
      editItem(folder, (meta) => {
        meta.stack = [];
      }),
    );
    await expect(stack).rejects.toThrow("store has no meta.stack.");
  });
});

describe("the rules of a template's folder", () => {
  it("refuses frameworks with different routes, naming both lists", async () => {
    const build = buildChanged("routes", async (folder) => {
      const file = path.join(folder, "vite/routes.tsx");
      const source = await readFile(file, "utf8");
      await writeFile(file, source.replace(/.*"\/checkout".*\n/, ""));
    });
    await expect(build).rejects.toThrow(
      /store must have the same routes in both frameworks\. Next\.js: .*\/checkout.* Vite: \/, \/products\/:slug, \/orders\/:id\./,
    );
  });

  it("refuses a Vite page outside the template's own folder", async () => {
    const build = buildChanged("pages", (folder) =>
      writeFile(path.join(folder, "vite/pages/home.tsx"), "export default () => null;\n"),
    );
    await expect(build).rejects.toThrow("store: vite/pages/home.tsx belongs in vite/pages/store/");
  });

  it("refuses a framework's part that would take a shared one's place", async () => {
    const build = buildChanged("clash", async (folder) => {
      await mkdir(path.join(folder, "next/components"), { recursive: true });
      await writeFile(path.join(folder, "next/components/catalog.ts"), "export const a = 1;\n");
    });
    await expect(build).rejects.toThrow("installs over shared/catalog.ts");
  });

  it("points imports where the files install, and refuses one uses doesn't name", () => {
    const link = (source: string, file: string, uses: string[] = []) =>
      linkTemplateImports(source, { name: "store", uses }, file, { icon: "ui" });
    expect(link('from "../../../src/card"', "shared/a.tsx", ["card"])).toBe(
      'from "@/components/ui/card"',
    );
    expect(link('from "../../../lib/icon/icon"', "shared/a.tsx", ["icon"])).toBe(
      'from "@/components/ui/icon"',
    );
    expect(link('from "../../../lib/csv/csv"', "shared/a.tsx", ["csv"])).toBe('from "@/lib/csv"');
    expect(link('from "../../../lib/shop/cart"', "shared/a.tsx", ["shop"])).toBe(
      'from "@/lib/shop/cart"',
    );
    expect(link('from "./b"', "shared/a.tsx")).toBe('from "./b"');
    expect(() => link('from "../../../src/card"', "shared/a.tsx")).toThrow(
      'store: shared/a.tsx imports ../../../src/card; add "card" to uses in its item.json.',
    );
    expect(() => link('from "../../next/app/page"', "vite/pages/a.tsx")).toThrow(
      "which installs elsewhere",
    );
  });

  it("reads routes from an app folder and from route objects alike", () => {
    expect(
      nextRoutes(["page.tsx", "(shop)/products/[slug]/page.tsx", "layout.tsx", "a/not-found.tsx"]),
    ).toEqual(["/", "/products/:slug"]);
    expect(routePaths('[{ path: "/" }, { path: "/products/:slug" }]')).toEqual([
      "/",
      "/products/:slug",
    ]);
  });
});
