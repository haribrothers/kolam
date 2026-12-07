import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";

async function initialised() {
  const dir = await project("next-app");
  const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
  expect(run.exitCode).toBe(0);
  return dir;
}

const fontPackages = ["@fontsource-variable/geist", "@fontsource-variable/geist-mono"];

/** Takes the theme's font packages out of package.json, as in a project that never had them. */
async function removeFonts(dir: string): Promise<void> {
  const file = path.join(dir, "package.json");
  const pkg = await readJson(file);
  for (const name of fontPackages) delete pkg.dependencies[name];
  await writeFile(file, JSON.stringify(pkg, null, 2));
}

describe("US-TOK-05 kolam theme", () => {
  it("replaces the theme block and sets kolam.json theme", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "add", "turmeric"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after).toContain("/* kolam:theme turmeric */");
    expect(after).not.toContain("/* kolam:theme kolam */");
    expect(after).toContain("--k-accent-500: #e8a317;");
    expect(after.match(/\/\* kolam:theme end \*\//g)).toHaveLength(1);
    // Light and dark values on :root and data-mode, so no data-theme attribute is needed.
    const block = after.slice(after.indexOf("/* kolam:theme turmeric */"));
    expect(block).toContain(':where(:root, [data-mode="light"]) {');
    expect(block).toContain(':where([data-mode="dark"]) {');
    expect(block).not.toContain("[data-theme=");
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("turmeric");
  });

  it("refuses to replace a hand-edited block under --yes", async () => {
    const dir = await initialised();
    const file = path.join(dir, css);
    const edited = (await readFile(file, "utf8")).replace(
      "--k-vermilion-500: #e0502a;",
      "--k-vermilion-500: #D04020;",
    );
    await writeFile(file, edited);
    const run = await kolam(["theme", "add", "turmeric", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ The kolam theme block has local changes. Run kolam theme add turmeric without --yes to review them.",
    );
    expect(await readFile(file, "utf8")).toBe(edited);
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("kolam");
    const json = await kolam(["theme", "add", "turmeric", "--yes", "--json"], { cwd: dir });
    expect(json.exitCode).toBe(1);
    expect(JSON.parse(json.stdout).error.code).toBe("E_CONFIRM_REQUIRED");
  });

  it("adds a scoped block after the theme block and keeps kolam.json theme", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "add", "peacock", "--scoped"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after.indexOf("/* kolam:theme-scoped peacock */")).toBeGreaterThan(
      after.indexOf("/* kolam:theme end */"),
    );
    expect(after).toContain('[data-theme="peacock"] {');
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("kolam");
  });

  it("lists the free built-in themes", async () => {
    const run = await kolam(["theme", "list"], { cwd: await initialised() });
    expect(
      run.stdout
        .split("\n")
        .filter(Boolean)
        .map((line) => line.split(/\s+/)[0]),
    ).toEqual(["kolam", "neutral", "turmeric", "peacock", "indigo", "high-contrast"]);
  });

  it("refuses an unknown theme and lists the valid ids", async () => {
    const run = await kolam(["theme", "add", "saffron"], { cwd: await initialised() });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "There's no built-in theme called saffron. Use one of kolam, neutral, turmeric, peacock, indigo, high-contrast.",
    );
    const json = await kolam(["theme", "add", "saffron", "--json"], { cwd: await initialised() });
    expect(json.exitCode).toBe(1);
    expect(JSON.parse(json.stdout).error.code).toBe("E_NOT_FOUND");
  });

  it("imports the new theme's fonts at the top of its block", async () => {
    const dir = await initialised();
    await kolam(["theme", "add", "turmeric"], { cwd: dir });
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after.split("\n").slice(0, 4)).toEqual([
      '@import "tailwindcss";',
      "/* kolam:theme turmeric */",
      '@import "@fontsource-variable/geist";',
      '@import "@fontsource-variable/geist-mono";',
    ]);
    expect(after.match(/@import "@fontsource-variable\/geist";/g)).toHaveLength(1);
  });

  it("installs the theme's font packages the project is missing", async () => {
    const dir = await initialised();
    await removeFonts(dir);
    const run = await kolam(["theme", "add", "turmeric"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.installs).toEqual([`npm install ${fontPackages.join(" ")}`]);
    expect(run.stdout).toContain(`✔ Installed ${fontPackages.join(", ")} for turmeric's fonts`);

    const json = await kolam(["theme", "add", "peacock", "--json"], { cwd: dir });
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout).result).toEqual({
      theme: "peacock",
      css,
      packages: fontPackages,
      unusedPackages: [],
      backup: expect.stringMatching(/^\.kolam\/backup\//),
    });
  });

  it("installs nothing when the project has the theme's fonts", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "add", "indigo", "--json"], { cwd: dir });
    expect(run.installs).toEqual([]);
    expect(JSON.parse(run.stdout).result).toMatchObject({ packages: [], unusedPackages: [] });
  });

  it("keeps the new block and prints the install command when installing the fonts fails", async () => {
    const dir = await initialised();
    await removeFonts(dir);
    const run = await kolam(["theme", "add", "turmeric"], { cwd: dir, installExit: 1 });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      `Installing the theme's fonts failed. Your files are written; run: npm install ${fontPackages.join(" ")}`,
    );
    expect(await readFile(path.join(dir, css), "utf8")).toContain("/* kolam:theme turmeric */");
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("turmeric");
  });

  it("treats an edited font import as a hand edit", async () => {
    const dir = await initialised();
    const file = path.join(dir, css);
    const edited = (await readFile(file, "utf8")).replace(
      '@import "@fontsource-variable/geist-mono";',
      '@import "@fontsource/geist-mono/400.css";',
    );
    await writeFile(file, edited);
    const run = await kolam(["theme", "add", "turmeric", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("✖ The kolam theme block has local changes.");
    expect(await readFile(file, "utf8")).toBe(edited);
  });

  it("names the font packages a scoped theme needs instead of importing them", async () => {
    const dir = await initialised();
    await removeFonts(dir);
    const run = await kolam(["theme", "add", "peacock", "--scoped"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.installs).toEqual([]);
    expect(run.stdout).toContain(
      `! peacock uses the font Geist. Install @fontsource-variable/geist and add @import "@fontsource-variable/geist"; at the top of ${css}.`,
    );
    expect(run.stdout).toContain(
      `! peacock uses the font Geist Mono. Install @fontsource-variable/geist-mono and add @import "@fontsource-variable/geist-mono"; at the top of ${css}.`,
    );
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    const scoped = after.slice(after.indexOf("/* kolam:theme-scoped peacock */"));
    expect(scoped).not.toContain("@import");

    const json = await kolam(["theme", "add", "peacock", "--scoped", "--json"], { cwd: dir });
    expect(JSON.parse(json.stdout).result.missingPackages).toEqual(fontPackages);
  });

  it("adds a scoped theme without a note when the project has its fonts", async () => {
    const run = await kolam(["theme", "add", "peacock", "--scoped"], { cwd: await initialised() });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).not.toContain("uses the font");
  });

  it("starts a project on another theme with init --theme", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai", "--theme", "turmeric"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("turmeric");
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after).toContain('@import "tailwindcss";\n/* kolam:theme turmeric */');
    expect(after).toContain("--accent: var(--k-accent-500);");
  });
});
