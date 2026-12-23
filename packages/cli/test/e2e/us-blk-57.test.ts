import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, readText, registry } from "./support";
import { templateItems } from "./template-fixtures";

afterEach(cleanup);

const starters = fileURLToPath(new URL("../../../../templates/", import.meta.url));
/** A clone of a starter: what its mirror holds, without what a local build left there. */
async function clone(name: string): Promise<string> {
  const dir = await project({});
  await cp(path.join(starters, name), dir, {
    recursive: true,
    filter: (source) => !/[\\/](?:node_modules|\.next|dist)$/.test(source),
  });
  return dir;
}

describe("US-BLK-57 What each starter needs for Kolam's components", () => {
  it("lets the Next.js page keep the saved light or dark mode that is there before React", async () => {
    const layout = await readText(path.join(starters, "next-app/src/app/layout.tsx"));
    expect(layout).toMatch(/<html lang="en" suppressHydrationWarning>/);
  });

  it("knows Node's types in the Vite app, which components use for process.env", async () => {
    const app = await readJson(path.join(starters, "vite-app/tsconfig.app.json"));
    expect(app.compilerOptions.types).toContain("node");
    const { devDependencies } = await readJson(path.join(starters, "vite-app/package.json"));
    expect(devDependencies).toHaveProperty("@types/node");
  });
});

describe.each([
  ["next-app", "src/app/globals.css"],
  ["vite-app", "src/index.css"],
])("US-BLK-57 The %s starter", (name, css) => {
  it("has the Kolam theme, kolam.json and kolam.lock in place, as kolam init writes them", async () => {
    const dir = await clone(name);
    const shipped = await readJson(path.join(dir, "kolam.json"));
    const theme = await readText(path.join(dir, css));
    const utils = await readText(path.join(dir, "src/lib/utils.ts"));
    expect(await readJson(path.join(dir, "kolam.lock"))).toEqual({
      lockfileVersion: 1,
      items: {},
    });

    // The same app before Kolam, set up by the CLI of today.
    for (const file of ["kolam.json", "kolam.lock", "src/lib/utils.ts"]) {
      await rm(path.join(dir, file));
    }
    await writeFile(
      path.join(dir, css),
      theme.replace(/\/\* kolam:theme kolam \*\/[\s\S]*\/\* kolam:theme end \*\/\n?/, ""),
    );
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const { ai, ...written } = await readJson(path.join(dir, "kolam.json"));
    expect(ai).toBe(false);
    expect(shipped).toEqual(written);
    expect(await readText(path.join(dir, css))).toBe(theme);
    expect(await readText(path.join(dir, "src/lib/utils.ts"))).toBe(utils);
    // Every package the setup needs is in the starter's package.json already.
    expect(run.installs).toEqual([]);
  });

  it("takes a component right away", async () => {
    const source = await registry(templateItems);
    const dir = await clone(name);
    const run = await kolam(["add", "button", "--yes", "--registry", source.url], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "src/components/ui/button.tsx"), "utf8")).toContain(
      "Button",
    );
    const doctor = await kolam(["doctor", "--registry", source.url], { cwd: dir });
    expect(doctor.stdout).toContain("✔ aliases match tsconfig.json paths");
    expect(doctor.exitCode).toBe(0);
  });

  it("carries no lockfile, workflow or notice of its own", async () => {
    const files = await readdir(path.join(starters, name));
    expect(files).not.toContain(".github");
    for (const file of files) expect(file).not.toMatch(/lock\.(?:yaml|json)$|CONTRIBUTING|NOTICE/i);
  });
});
