import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { kolamJson, type RegistryItem, registryManifest } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { integrity } from "./integrity";
import { readTemplateProject, templateRoutes } from "./template";
import { planItemFiles } from "./write-files";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "kolam-template-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const file = (target: string, filePath: string, content = "export {};\n") => ({
  path: filePath,
  target,
  content,
  sha256: integrity(content),
});
const shop: RegistryItem = {
  name: "shop",
  kind: "template",
  version: "0.1.0",
  title: "Shop",
  status: "preview",
  files: [file("components", "catalog.ts")],
  variants: {
    next: { files: [file("app", "page.tsx"), file("app", "products/[slug]/page.tsx")] },
    vite: {
      files: [
        file("pages", "shop/home.tsx"),
        file("routes", "routes.tsx", 'import a from "@/lib/a";\nexport const routes = [];\n'),
      ],
    },
  },
};
const config = (aliases = {}) => kolamJson.parse({ tailwind: { css: "src/index.css" }, aliases });

async function project(dependencies: string[], ...folders: string[]) {
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({ dependencies: Object.fromEntries(dependencies.map((name) => [name, "1"])) }),
  );
  await writeFile(
    path.join(root, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
  );
  for (const folder of folders) await mkdir(path.join(root, folder), { recursive: true });
}
const planned = async (item = shop) =>
  (await planItemFiles(item, root, config())).map(({ path, route }) => (route ? [path] : path));

describe("US-BLK-59 where a template's files go", () => {
  it("puts App Router pages in the project's app folder, and marks them as routes", async () => {
    await project(["next"], "src/app");
    expect(await planned()).toEqual([
      "src/components/templates/shop/catalog.ts",
      ["src/app/page.tsx"],
      ["src/app/products/[slug]/page.tsx"],
    ]);
    await mkdir(path.join(root, "app"));
    expect(await planned()).toContainEqual(["app/page.tsx"]);
  });

  it("puts a Vite app's pages in src/pages, and leaves the route objects to the caller", async () => {
    await project(["vite", "react-router"]);
    expect(await planned()).toEqual([
      "src/components/templates/shop/catalog.ts",
      ["src/pages/shop/home.tsx"],
    ]);
    expect(templateRoutes(shop, config({ lib: "~/lib" }))).toContain('from "~/lib/a"');
  });

  it("refuses React Router framework mode, the Pages Router and other apps", async () => {
    const message =
      "Templates need Next.js (App Router) or Vite + React Router. React Router framework mode isn’t supported.";
    for (const packages of [
      ["vite", "react-router", "@react-router/dev"],
      ["next"],
      ["vite"],
      ["express"],
    ]) {
      await project(packages);
      await expect(readTemplateProject(root)).rejects.toMatchObject({
        code: "E_UNSUPPORTED_SETUP",
        message,
      });
    }
  });

  it("refuses a framework the template has no files for", async () => {
    await project(["vite", "react-router"]);
    const nextOnly = { ...shop, variants: { next: shop.variants?.next } } as RegistryItem;
    await expect(planItemFiles(nextOnly, root, config())).rejects.toMatchObject({
      code: "E_UNSUPPORTED_SETUP",
      message: "shop has no files for Vite + React Router.",
    });
  });
});

describe("a template in a registry's manifest", () => {
  const manifest = (item: object) =>
    registryManifest.safeParse({
      name: "acme",
      items: [{ name: "shop", version: "0.1.0", title: "Shop", files: [], ...item }],
    });
  const pages = { files: [{ path: "a/**/*", target: "app" }] };

  it("needs a variant for a framework, which nothing else can have", () => {
    expect(manifest({ kind: "template", variants: { next: pages } }).success).toBe(true);
    expect(manifest({ kind: "template" }).error?.issues[0]?.message).toContain("variants.next");
    expect(manifest({ kind: "block", variants: { next: pages } }).error?.issues[0]?.message).toBe(
      "Only templates have next and vite variants.",
    );
  });
});
