import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
import { nextPages, templateItems } from "./template-fixtures";

afterEach(cleanup);

const npm = "npm/11.6.0 node/v24.0.0 darwin arm64";
const run = (
  dir: string,
  source: TestRegistry,
  args: string[],
  options: { agent?: string; installExit?: number } = {},
) =>
  kolam(["init", ...args], {
    cwd: dir,
    env: { KOLAM_REGISTRY_URL: source.url, npm_config_user_agent: options.agent ?? npm },
    ...(options.installExit ? { installExit: options.installExit } : {}),
  });
const there = (dir: string, file: string) =>
  stat(path.join(dir, file)).then(
    () => true,
    () => false,
  );
/** Every file with its content, to prove that a refused run changed nothing. */
async function snapshot(dir: string): Promise<Record<string, string>> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files: Record<string, string> = {};
  for (const entry of entries) {
    const file = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && !file.includes("node_modules")) {
      files[path.relative(dir, file)] = await readFile(file, "utf8");
    }
  }
  return files;
}

describe("US-CLI-52 A new app from a template", () => {
  it("copies the Next.js starter when it can't ask, and puts the template on top", async () => {
    const source = await registry(templateItems);
    const dir = await project({});
    const result = await run(dir, source, ["-t", "shop"]);
    expect(result.stdout).not.toContain("Which framework?");
    expect(result.exitCode).toBe(0);
    expect(await readText(path.join(dir, "src/app/page.tsx"))).toBe(nextPages["page.tsx"]);
    expect(await readText(path.join(dir, "src/app/checkout/page.tsx"))).toBe(
      nextPages["checkout/page.tsx"],
    );
    expect(await there(dir, "src/components/templates/shop/catalog.ts")).toBe(true);
    expect(await there(dir, "src/components/ui/button.tsx")).toBe(true);
    expect(await there(dir, ".gitignore")).toBe(true);
    expect((await readJson(path.join(dir, "package.json"))).dependencies.next).toBeDefined();
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual(["button", "shop"]);
    expect(lock.items.shop.files["src/app/page.tsx"]).toMatch(/^sha256-/);
    expect(result.installs).toEqual(["npm install libphonenumber-js"]);
    expect(result.stdout.trimEnd().split("\n").at(-1)).toBe(
      "Done. Run npm run dev to open your app.",
    );
  });

  it("takes the Vite starter with --framework vite, with the template's routes in place", async () => {
    const source = await registry(templateItems);
    const dir = await project({});
    const result = await run(dir, source, ["--template", "shop", "--framework", "vite"]);
    expect(result.exitCode).toBe(0);
    const routes = await readText(path.join(dir, "src/routes.tsx"));
    expect(routes).toContain('{ path: "/", Component: ShopHome }');
    expect(await there(dir, "src/pages/shop/home.tsx")).toBe(true);
    expect(await there(dir, "src/components/ui/button.tsx")).toBe(true);
    // The starter's own front page is gone, and its router already uses the routes.
    expect(await there(dir, "src/pages/home.tsx")).toBe(false);
    expect(result.stdout).not.toContain("Add it to your router");
    expect((await readJson(path.join(dir, "kolam.json"))).rsc).toBe(false);
  });

  it("applies the flags to the starter's kolam.json and theme block, as init would", async () => {
    const source = await registry(templateItems);
    const flags = "--theme turmeric --primitives radix --icons tabler --layout inset".split(" ");
    flags.push(..."--density compact --radius lg --ai cursor".split(" "));
    const dir = await project({});
    const made = await run(dir, source, ["-t", "shop", ...flags]);
    expect(made.exitCode).toBe(0);
    expect(await readJson(path.join(dir, "kolam.json"))).toMatchObject({
      theme: "turmeric",
      primitives: "radix",
      iconLibrary: "tabler",
      style: "inset",
      density: "compact",
      radius: "lg",
      ai: { tools: ["cursor"] },
    });
    expect(await there(dir, ".cursor/rules/kolam.mdc")).toBe(true);
    const css = await readText(path.join(dir, "src/app/globals.css"));
    expect(css.match(/kolam:theme (?!end)\w+/g)).toEqual(["kolam:theme turmeric"]);

    // The same flags on a project of its own give the same CSS.
    const other = await project("next-app");
    await kolam(["init", "--yes", ...flags], { cwd: other });
    const block = /\/\* kolam:theme [\s\S]*$/;
    expect(block.exec(css)?.[0].trimEnd()).toBe(
      block.exec(await readText(path.join(other, "src/app/globals.css")))?.[0].trimEnd(),
    );
  });

  it("keeps the starter as it is without flags, apart from the package's name", async () => {
    const source = await registry(templateItems);
    const dir = await project({});
    await run(dir, source, ["-t", "shop"]);
    const starter = fileURLToPath(new URL("../../../../templates/next-app/", import.meta.url));
    for (const file of ["kolam.json", "src/app/globals.css", "src/app/layout.tsx"]) {
      expect(await readText(path.join(dir, file)), file).toBe(
        await readText(path.join(starter, file)),
      );
    }
    expect((await readJson(path.join(dir, "package.json"))).name).toBe(
      path.basename(dir).toLowerCase(),
    );
  });

  it("names the package manager it was started with", async () => {
    const source = await registry(templateItems);
    for (const [agent, name] of [
      ["pnpm/10.34.0 npm/? node/v24", "pnpm"],
      ["yarn/4.9.0 npm/? node/v24", "yarn"],
      ["bun/1.3.0 npm/? node/v24", "bun"],
    ] as const) {
      const result = await run(await project({}), source, ["-t", "shop"], { agent });
      expect(result.installs).toEqual([`${name} add libphonenumber-js`]);
      expect(result.stdout).toContain(`Done. Run ${name} run dev to open your app.`);
    }
  });

  it("starts in a folder where only git has been", async () => {
    const source = await registry(templateItems);
    const dir = await project({ ".git/HEAD": "ref: refs/heads/main\n" });
    expect((await run(dir, source, ["-t", "shop"])).exitCode).toBe(0);
  });

  it("leaves the folder empty when the packages can't be installed", async () => {
    const source = await registry(templateItems);
    const dir = await project({ ".git/HEAD": "ref: refs/heads/main\n" });
    const result = await run(dir, source, ["-t", "shop"], { installExit: 1 });
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toContain("Installing packages with npm failed");
    expect(await readdir(dir)).toEqual([".git"]);
  });

  it("lists the templates there are for an unknown one, and writes nothing", async () => {
    const source = await registry(templateItems);
    const dir = await project({});
    for (const name of ["nope", "button"]) {
      const result = await run(dir, source, ["-t", name]);
      expect(result.exitCode).toBe(1);
      expect(result.stdout).toContain(
        `✖ Unknown template “${name}”. Available: shop, diary, zine.`,
      );
    }
    const json = await run(dir, source, ["-t", "nope", "--json"]);
    expect(JSON.parse(json.stdout).error.code).toBe("E_NOT_FOUND");
    expect(await readdir(dir)).toEqual([]);
  });

  it("checks every flag before it asks for anything or writes", async () => {
    const source = await registry(templateItems);
    const dir = await project({});
    for (const [flag, value] of [
      ["--framework", "remix"],
      ["--theme", "plaid"],
      ["--radius", "huge"],
    ] as const) {
      const result = await run(dir, source, ["-t", "shop", flag, value]);
      expect(result.exitCode).toBe(1);
      expect(result.stdout).toContain(flag);
    }
    expect((await run(dir, source, ["--framework", "vite"])).stdout).toContain(
      "it goes with --template",
    );
    expect(await readdir(dir)).toEqual([]);
    expect(source.requests).toEqual([]);
  });

  it("refuses a folder that has something else in it", async () => {
    const source = await registry(templateItems);
    const files = [
      { "notes.txt": "Buy clay\n" },
      { "package.json": JSON.stringify({ dependencies: { express: "5" } }) },
    ] as Record<string, string>[];
    for (const content of files) {
      const dir = await project(content);
      const before = await snapshot(dir);
      const result = await run(dir, source, ["-t", "shop"]);
      expect(result.exitCode).toBe(1);
      expect(result.stdout).toContain(
        "✖ No React project here. Run kolam init -t shop in an empty folder to start a new app.",
      );
      expect(await snapshot(dir)).toEqual(before);
    }
  });

  it("reports the whole app with --json", async () => {
    const source = await registry(templateItems);
    const result = await run(await project({}), source, ["-t", "shop", "--json"]);
    const { ok, command, result: report } = JSON.parse(result.stdout);
    expect({ ok, command }).toEqual({ ok: true, command: "init" });
    expect(report).toMatchObject({ framework: "next", template: "shop" });
    expect(report.files).toContainEqual({ path: "src/app/page.tsx", status: "new" });
    expect(report.items.map((item: { name: string }) => item.name)).toEqual(["button", "shop"]);
    expect(report.packages).toEqual(["libphonenumber-js"]);
  });
});

describe("US-CLI-52 A template in a project without kolam.json", () => {
  it("runs init and adds the template, leaving pages that are there", async () => {
    const source = await registry(templateItems);
    const dir = await project("next-app");
    const home = await readText(path.join(dir, "src/app/page.tsx"));
    const result = await run(dir, source, ["-t", "shop", "--yes"]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Project settings");
    expect(result.stdout).toContain("Skipped src/app/page.tsx (already exists)");
    expect(result.stdout).toContain("Done. Run npm run dev to open your app.");
    expect(await readText(path.join(dir, "src/app/page.tsx"))).toBe(home);
    expect(await there(dir, "src/app/checkout/page.tsx")).toBe(true);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual(["button", "shop", "skill"]);
    expect(lock.items.shop.files).not.toHaveProperty("src/app/page.tsx");
    // init's packages and the template's go in together.
    expect(result.installs).toHaveLength(1);
  });

  it("puts everything back when the packages can't be installed", async () => {
    const source = await registry(templateItems);
    const dir = await project("vite-app");
    const before = await snapshot(dir);
    const result = await run(dir, source, ["-t", "shop", "--yes"], { installExit: 1 });
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toContain("so every file was put back");
    expect(await snapshot(dir)).toEqual(before);
    expect(await there(dir, ".kolam")).toBe(false);
    expect(await there(dir, "src/components")).toBe(false);
  });

  it("writes nothing when a component here differs and nobody can be asked", async () => {
    const source = await registry(templateItems);
    const dir = await project("next-app");
    await mkdir(path.join(dir, "src/components/ui"), { recursive: true });
    await writeFile(path.join(dir, "src/components/ui/button.tsx"), "export const mine = 1;\n");
    const before = await snapshot(dir);
    const result = await run(dir, source, ["-t", "shop", "--yes"]);
    expect(result.exitCode).toBe(2);
    expect(result.stdout).toContain("src/components/ui/button.tsx is already here");
    expect(await snapshot(dir)).toEqual(before);
  });

  it("writes nothing for an unknown template or the other framework", async () => {
    const source = await registry(templateItems);
    const dir = await project("next-app");
    const before = await snapshot(dir);
    expect((await run(dir, source, ["-t", "nope", "--yes"])).stdout).toContain("Unknown template");
    const other = await run(dir, source, ["-t", "shop", "--yes", "--framework", "vite"]);
    expect(other.exitCode).toBe(1);
    expect(other.stdout).toContain("This is a Next.js project.");
    expect(await snapshot(dir)).toEqual(before);
  });

  it("stops at a project that is set up already", async () => {
    const source = await registry(templateItems);
    const dir = await project("next-app");
    await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    const before = await snapshot(dir);
    const result = await run(dir, source, ["-t", "shop", "--yes"]);
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toContain(
      "✖ This project is already set up. Run kolam add shop to add a template.",
    );
    expect(await snapshot(dir)).toEqual(before);
  });
});
