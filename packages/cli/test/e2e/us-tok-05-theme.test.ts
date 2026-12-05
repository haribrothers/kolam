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

describe("US-TOK-05 kolam theme", () => {
  it("replaces the theme block and sets kolam.json theme", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "add", "turmeric"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after).toContain("/* kolam:theme turmeric */");
    expect(after).not.toContain("/* kolam:theme kolam */");
    expect(after).toContain("--k-accent-500: #E8A317;");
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
      "--k-vermilion-500: #E0502A;",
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
