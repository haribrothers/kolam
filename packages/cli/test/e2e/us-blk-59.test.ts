import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FixtureName } from "@internal/testing/fixtures";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  kolam,
  project,
  readJson,
  readText,
  registry,
  type TestRegistry,
} from "./support";
import { nextPages, shop, templateItems, vitePages } from "./template-fixtures";

afterEach(cleanup);

async function setUp(fixture: FixtureName) {
  const source = await registry(templateItems);
  const dir = await project(fixture);
  expect((await kolam(["init", "--yes", "--no-ai"], { cwd: dir })).exitCode).toBe(0);
  return { source, dir };
}
const add = (dir: string, source: TestRegistry, ...args: string[]) =>
  kolam(["add", "shop", "--registry", source.url, ...args], { cwd: dir });
interface FileRow {
  path: string;
  status: string;
  routes?: { added: string[]; skipped: string[] };
}
const filesOf = (stdout: string): FileRow[] =>
  JSON.parse(stdout).result.items.find((item: { name: string }) => item.name === "shop").files;
const home = "src/app/page.tsx";

describe("US-BLK-59 Add a template to a project", () => {
  it("installs its parts, pages and packages, and records them in kolam.lock", async () => {
    const { source, dir } = await setUp("next-app");
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ shop — 2 files, plus 1 component");
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.shop).toMatchObject({ version: "1.0.0", uses: ["button"] });
    expect(Object.keys(lock.items.shop.files)).toEqual([
      "src/components/templates/shop/catalog.ts",
      "src/app/checkout/page.tsx",
    ]);
  });

  it("skips a page that is there with --yes, says so and still exits 0", async () => {
    const { source, dir } = await setUp("next-app");
    const mine = await readFile(path.join(dir, home), "utf8");
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(`Skipped ${home} (already exists)`);
    expect(await readFile(path.join(dir, home), "utf8")).toBe(mine);
  });

  it("gives a skipped page the status skipped with --json", async () => {
    const { source, dir } = await setUp("next-app");
    const run = await add(dir, source, "--yes", "--json");
    expect(run.exitCode).toBe(0);
    expect(filesOf(run.stdout)).toContainEqual({ path: home, status: "skipped" });
    expect(filesOf(run.stdout)).toContainEqual({
      path: "src/app/checkout/page.tsx",
      status: "written",
    });
  });

  it("backs a page up and replaces it with --prefer registry", async () => {
    const { source, dir } = await setUp("next-app");
    const mine = await readFile(path.join(dir, home), "utf8");
    const run = await add(dir, source, "--yes", "--prefer", "registry");
    expect(run.exitCode).toBe(0);
    expect(await readText(path.join(dir, home))).toBe(nextPages["page.tsx"]);
    const backup = /\.kolam\/backup\/[^/]+\//.exec(run.stdout)?.[0];
    expect(await readFile(path.join(dir, backup ?? "", home), "utf8")).toBe(mine);
    expect((await kolam(["restore", "--yes"], { cwd: dir })).exitCode).toBe(0);
    expect(await readFile(path.join(dir, home), "utf8")).toBe(mine);
  });

  it("changes nothing the second time", async () => {
    for (const fixture of ["next-app", "vite-app"] as const) {
      const { source, dir } = await setUp(fixture);
      await add(dir, source, "--yes", "--prefer", "registry");
      const run = await add(dir, source, "--yes", "--json");
      expect(run.exitCode).toBe(0);
      const changed = filesOf(run.stdout).filter((file) => file.status !== "unchanged");
      // The Vite project's own front page still stands in the way of the template's.
      expect(changed.map((file) => [file.path, file.status])).toEqual(
        fixture === "vite-app" ? [["src/routes.tsx", "skipped"]] : [],
      );
    }
  });

  it("adds route objects to src/routes.tsx and leaves the ones that are there", async () => {
    const { source, dir } = await setUp("vite-app");
    const before = `import Home from './pages/home'

// The front door
export const routes = [
  { path: '/', Component: Home }, // stays first
]
`;
    await writeFile(path.join(dir, "src/routes.tsx"), before);
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Skipped / in src/routes.tsx (already exists)");
    expect(run.stdout).toContain("✔ Added /checkout to src/routes.tsx");
    const after = await readText(path.join(dir, "src/routes.tsx"));
    expect(after).toBe(`import Home from './pages/home'
import ShopCheckout from './pages/shop/checkout'

// The front door
export const routes = [
  { path: '/', Component: Home }, // stays first
  { path: '/checkout', Component: ShopCheckout },
]
`);
    expect(await readText(path.join(dir, "src/pages/shop/checkout.tsx"))).toBe(
      vitePages["shop/checkout.tsx"],
    );
    // It is the owner's file: removing the template never deletes it.
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.shop.files).not.toHaveProperty("src/routes.tsx");
  });

  it("creates src/routes.tsx when there is none and says how to use it", async () => {
    const source = await registry(templateItems);
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { react: "19", "react-router-dom": "^7.1.0" },
        devDependencies: { vite: "8", tailwindcss: "4" },
      }),
      "tsconfig.json": JSON.stringify({ references: [{ path: "./tsconfig.app.json" }] }),
      "tsconfig.app.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
      "src/index.css": '@import "tailwindcss";\n',
    });
    await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "Created src/routes.tsx. Add it to your router: `createBrowserRouter([...routes])`",
    );
    expect(await readText(path.join(dir, "src/routes.tsx"))).toBe(shop.vite?.routes);
    expect(await readText(path.join(dir, "src/pages/shop/home.tsx"))).toBe(
      vitePages["shop/home.tsx"],
    );
    // The pages import react-router by its own name, at the version the project has.
    expect(run.installs.at(-1)).toBe("npm install libphonenumber-js react-router@^7.1.0");
  });

  it("says what to add by hand when the file has no list of routes", async () => {
    const { source, dir } = await setUp("vite-app");
    const own = "export const routes = createRoutesFromElements(null);\n";
    await writeFile(path.join(dir, "src/routes.tsx"), own);
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("src/routes.tsx has no routes array to add to");
    expect(run.stdout).toContain('{ path: "/checkout", Component: ShopCheckout },');
    expect(await readText(path.join(dir, "src/routes.tsx"))).toBe(own);
  });

  describe("a template that needs a Vite plugin", () => {
    const config = "vite.config.ts";
    const addZine = (dir: string, source: TestRegistry, ...args: string[]) =>
      kolam(["add", "zine", "--yes", "--registry", source.url, ...args], { cwd: dir });
    const from = "./src/components/templates/zine/zine-pages.ts";

    it("adds it to the project's config, backs that up, and does so once", async () => {
      const { source, dir } = await setUp("vite-app");
      const mine = await readText(path.join(dir, config));
      const run = await addZine(dir, source);
      expect(run.exitCode).toBe(0);
      expect(run.stdout).toContain("✔ Added zinePages to the plugins in vite.config.ts");
      const after = await readText(path.join(dir, config));
      expect(after).toBe(
        mine
          .replace(
            /(import \{ defineConfig \} from "vite";\n)/,
            `$1import zinePages from "${from}";\n`,
          )
          .replace("tailwindcss()]", "tailwindcss(), zinePages()]"),
      );
      const backup = /\.kolam\/backup\/[^/]+\//.exec(run.stdout)?.[0];
      expect(await readText(path.join(dir, backup ?? "", config))).toBe(mine);
      expect((await addZine(dir, source)).exitCode).toBe(0);
      expect(await readText(path.join(dir, config))).toBe(after);
    });

    it("leaves a config it can't read alone, and prints the lines to add", async () => {
      const { source, dir } = await setUp("vite-app");
      const own = 'import { ours } from "./tools/vite";\n\nexport default ours({ plugins: [] });\n';
      await writeFile(path.join(dir, config), own);
      const run = await addZine(dir, source);
      expect(run.exitCode).toBe(0);
      expect(run.stdout).toContain("vite.config.ts has no plugins list Kolam can add to.");
      expect(run.stdout).toContain(`import zinePages from "${from}";`);
      expect(run.stdout).toContain("plugins: [zinePages()],");
      expect(await readText(path.join(dir, config))).toBe(own);
      const json = await addZine(dir, source, "--json");
      const files = JSON.parse(json.stdout).result.items.find(
        (item: { name: string }) => item.name === "zine",
      ).files;
      expect(files).toContainEqual({
        path: config,
        status: "skipped",
        plugins: { added: [], byHand: expect.stringContaining("zinePages()") },
      });
    });

    it("needs none in a Next.js project", async () => {
      const { source, dir } = await setUp("next-app");
      const run = await addZine(dir, source);
      expect(run.exitCode).toBe(0);
      expect(run.stdout).not.toContain("plugins");
    });
  });

  it("refuses React Router framework mode before it writes anything", async () => {
    const source = await registry(templateItems);
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { react: "19", "react-router": "7" },
        devDependencies: { "@react-router/dev": "7", vite: "8", tailwindcss: "4" },
      }),
      "tsconfig.json": "{}",
      "app/app.css": '@import "tailwindcss";\n',
    });
    await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    const lock = await readFile(path.join(dir, "kolam.lock"), "utf8").catch(() => null);
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ Templates need Next.js (App Router) or Vite + React Router. React Router framework mode isn’t supported.",
    );
    expect(await readFile(path.join(dir, "kolam.lock"), "utf8").catch(() => null)).toBe(lock);
  });

  it("shows what a dry run would do and writes nothing", async () => {
    const { source, dir } = await setUp("vite-app");
    const before = await readText(path.join(dir, "src/routes.tsx"));
    const run = await add(dir, source, "--dry-run");
    expect(run.stdout).toContain("src/routes.tsx  would add /checkout");
    expect(await readText(path.join(dir, "src/routes.tsx"))).toBe(before);
  });

  it("updates pages nobody touched, leaves edited ones and never adds routes back", async () => {
    const { source, dir } = await setUp("vite-app");
    await add(dir, source, "--yes");
    const checkout = path.join(dir, "src/pages/shop/checkout.tsx");
    await writeFile(checkout, "export default () => null;\n");
    const routes = (await readText(path.join(dir, "src/routes.tsx"))).replace(
      /.*path: "\/checkout".*\n/,
      "",
    );
    await writeFile(path.join(dir, "src/routes.tsx"), routes);
    const pages = { ...vitePages, "shop/home.tsx": "export default () => <h1>New</h1>;\n" };
    await source.publish([
      ...templateItems.filter((item) => item.name !== "shop"),
      { ...shop, version: "1.1.0", vite: { pages, routes: shop.vite?.routes ?? "" } },
    ]);
    const run = await kolam(["update", "--yes", "--registry", source.url], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Skipped src/pages/shop/checkout.tsx (already exists)");
    expect(await readText(path.join(dir, "src/pages/shop/home.tsx"))).toContain("New");
    expect(await readText(checkout)).toBe("export default () => null;\n");
    expect(await readText(path.join(dir, "src/routes.tsx"))).toBe(routes);
  });

  it("puts the project back when a file can't be written half way", async () => {
    const { source, dir } = await setUp("next-app");
    // A folder where the page has to go: the write fails after the first files are in.
    await mkdir(path.join(dir, "src/app/checkout/page.tsx"), { recursive: true });
    const lock = await readFile(path.join(dir, "kolam.lock"), "utf8").catch(() => null);
    const run = await add(dir, source, "--yes");
    expect(run.exitCode).not.toBe(0);
    expect(await readFile(path.join(dir, "kolam.lock"), "utf8").catch(() => null)).toBe(lock);
    await expect(
      readFile(path.join(dir, "src/components/templates/shop/catalog.ts")),
    ).rejects.toThrow();
  });
});
