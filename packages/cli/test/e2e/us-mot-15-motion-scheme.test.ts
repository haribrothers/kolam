import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateThemeBlock, tokens } from "@kolamui/tokens";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";

async function initialised(...flags: string[]) {
  const dir = await project("next-app");
  const run = await kolam(["init", "--yes", "--no-ai", ...flags], { cwd: dir });
  expect(run.exitCode, run.stdout).toBe(0);
  return dir;
}

const block = async (dir: string) => {
  const text = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
  return text.slice(
    text.indexOf("/* kolam:theme "),
    text.indexOf("/* kolam:theme end */") + "/* kolam:theme end */".length,
  );
};

const schemes = "standard, expressive, calm, snappy, productive";

describe("US-MOT-15 kolam theme set motion=<scheme>", () => {
  it("sets motion.scheme and writes the expressive durations, easings and springs", async () => {
    const dir = await initialised();
    const before = await readJson(path.join(dir, "kolam.json"));
    const run = await kolam(["theme", "set", "motion=expressive", "--json"], { cwd: dir });
    expect(run.exitCode, run.stdout).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result).toMatchObject({ theme: "kolam", motionScheme: "expressive" });

    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.motion).toEqual({ scheme: "expressive" });
    // The colours and the theme are left alone.
    expect(config.theme).toBe("kolam");
    expect(config.themeSeed).toBeUndefined();
    expect({ ...config, motion: undefined }).toEqual({ ...before, motion: undefined });

    const text = await block(dir);
    const values = tokens.motion.schemes.expressive;
    expect(text).toBe(
      generateThemeBlock(tokens, { theme: "kolam", style: "flat", motion: "expressive" }).trimEnd(),
    );
    expect(text).toContain(`--k-duration-fast: ${values["duration-fast"]};`);
    expect(text).toContain("--k-duration-base: 280ms;");
    expect(text).toContain(`--k-duration-slow: ${values["duration-slow"]};`);
    expect(text).toContain(`--k-duration-slower: ${values["duration-slower"]};`);
    expect(text).toContain("--k-ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);");
    expect(text).toContain("--k-ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);");
    expect(text).toContain("--spring-bouncy: 380 14;");
    // Fixed tokens keep their standard values.
    expect(text).toContain("--k-duration-tick: 600ms;");
    expect(text).toContain("--k-duration-page: 640ms;");
    expect(text).toContain("--k-duration-trace: 1200ms;");
    expect(text).toContain("--k-duration-loop: 1600ms;");
  });

  it("writes the same block as before for standard", async () => {
    const dir = await initialised();
    const before = await block(dir);
    expect(before).toContain("--k-duration-base: 200ms;");
    expect((await kolam(["theme", "set", "motion=calm"], { cwd: dir })).exitCode).toBe(0);
    expect(await block(dir)).toContain("--k-duration-base: 280ms;");
    const run = await kolam(["theme", "set", "motion=standard"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "✔ Set motion to standard. The durations, easings and springs in src/app/globals.css use the standard scheme.",
    );
    expect(await block(dir)).toBe(before);
    expect((await readJson(path.join(dir, "kolam.json"))).motion).toEqual({ scheme: "standard" });
  });

  it("keeps a custom theme's seed and colours, and the scheme through later changes", async () => {
    const dir = await initialised();
    expect((await kolam(["theme", "set", "accent=#2F6FB0"], { cwd: dir })).exitCode).toBe(0);
    const seed = (await readJson(path.join(dir, "kolam.json"))).themeSeed;
    expect((await kolam(["theme", "set", "motion=snappy"], { cwd: dir })).exitCode).toBe(0);
    let config = await readJson(path.join(dir, "kolam.json"));
    expect(config).toMatchObject({ theme: "local:custom", themeSeed: seed });
    let text = await block(dir);
    expect(text).toContain("--k-accent-500: #2f6fb0;");
    expect(text).toContain("--k-duration-base: 140ms;");

    // A later colour change and a theme change keep the scheme.
    expect((await kolam(["theme", "set", "neutral=slate"], { cwd: dir })).exitCode).toBe(0);
    expect(await block(dir)).toContain("--k-duration-base: 140ms;");
    expect((await kolam(["theme", "add", "peacock"], { cwd: dir })).exitCode).toBe(0);
    text = await block(dir);
    expect(text).toContain("/* kolam:theme peacock */");
    expect(text).toContain("--k-duration-base: 140ms;");
    config = await readJson(path.join(dir, "kolam.json"));
    expect(config.motion).toEqual({ scheme: "snappy" });
  });

  it("sets colours and motion in one call", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "accent=#2F6FB0", "motion=productive"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Set accent to #2F6FB0, motion to productive.");
    const text = await block(dir);
    expect(text).toContain("--k-duration-base: 110ms;");
    expect(text).toContain("--k-accent-500: #2f6fb0;");
    expect((await readJson(path.join(dir, "kolam.json"))).motion).toEqual({ scheme: "productive" });
  });

  it("refuses an unknown scheme with E_VALIDATION and lists the five", async () => {
    const dir = await initialised();
    const before = await readFile(path.join(dir, css), "utf8");
    const run = await kolam(["theme", "set", "motion=wild"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(`motion must be one of ${schemes}.`);
    const json = await kolam(["theme", "set", "motion=wild", "--json"], { cwd: dir });
    expect(json.exitCode).toBe(1);
    const { error } = JSON.parse(json.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe(`motion must be one of ${schemes}.`);
    expect(error.fields).toEqual([{ path: "motion", message: `Use one of ${schemes}.` }]);
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
    expect((await readJson(path.join(dir, "kolam.json"))).motion).toBeUndefined();
  });

  it("refuses motion= on a Studio theme like the other settings", async () => {
    const dir = await initialised();
    const file = path.join(dir, "kolam.json");
    const config = await readJson(file);
    await writeFile(file, JSON.stringify({ ...config, theme: "studio:abc123" }));
    const before = await readFile(path.join(dir, css), "utf8");
    const run = await kolam(["theme", "set", "motion=expressive", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const { error } = JSON.parse(run.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe(
      "This project uses the Studio theme studio:abc123. Change it in Studio, or start from a built-in theme with kolam theme add kolam.",
    );
    const accent = await kolam(["theme", "set", "accent=#2F6FB0", "--json"], { cwd: dir });
    expect(JSON.parse(accent.stdout).error.message).toBe(error.message);
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
  });
});

describe("US-MOT-15 kolam init --motion", () => {
  it("writes motion.scheme and the scheme's tokens into the new theme block", async () => {
    const dir = await initialised("--motion", "snappy");
    expect((await readJson(path.join(dir, "kolam.json"))).motion).toEqual({ scheme: "snappy" });
    const text = await block(dir);
    expect(text).toBe(
      generateThemeBlock(tokens, { theme: "kolam", style: "flat", motion: "snappy" }).trimEnd(),
    );
    expect(text).toContain("--k-duration-base: 140ms;");
  });

  it("leaves motion out of kolam.json and writes the standard block without the flag", async () => {
    const dir = await initialised();
    expect((await readJson(path.join(dir, "kolam.json"))).motion).toBeUndefined();
    expect(await block(dir)).toBe(
      generateThemeBlock(tokens, { theme: "kolam", style: "flat", motion: "standard" }).trimEnd(),
    );
  });

  it("refuses an unknown scheme with E_VALIDATION", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai", "--motion", "wild", "--json"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(1);
    const { error } = JSON.parse(run.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe(`--motion must be one of ${schemes}.`);
  });
});
