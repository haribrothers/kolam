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

const block = async (dir: string) => {
  const text = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
  return text.slice(text.indexOf("/* kolam:theme "), text.indexOf("/* kolam:theme end */"));
};

describe("US-TOK-12 kolam theme set", () => {
  it("rebuilds every colour from a new accent and keeps the seed in kolam.json", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "accent=#2F6FB0"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toMatch(
      /✔ Set accent to #2F6FB0\. Rebuilt \d+ colours in src\/app\/globals\.css; every contrast check passes\./,
    );
    const text = await block(dir);
    expect(text).toContain("/* kolam:theme local:custom */");
    expect(text).toContain("--k-accent-500: #2f6fb0;");
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.theme).toBe("local:custom");
    expect(config.themeSeed).toEqual({
      accent: "#2F6FB0",
      neutral: "stone",
      primary: "neutral",
      radius: "md",
      font: { sans: "Geist", mono: "Geist Mono" },
    });
  });

  it("changes only what a later call names, and sets the project radius", async () => {
    const dir = await initialised();
    expect((await kolam(["theme", "set", "accent=2F6FB0"], { cwd: dir })).exitCode).toBe(0);
    const run = await kolam(["theme", "set", "neutral=slate", "primary=accent", "radius=lg"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.themeSeed).toMatchObject({
      accent: "#2F6FB0",
      neutral: "slate",
      primary: "accent",
      radius: "lg",
    });
    expect(config.radius).toBe("lg");
    expect(await block(dir)).toContain("--k-neutral-");
  });

  it("starts from the project's built-in theme", async () => {
    const dir = await initialised();
    expect((await kolam(["theme", "add", "peacock"], { cwd: dir })).exitCode).toBe(0);
    expect((await kolam(["theme", "set", "radius=full"], { cwd: dir })).exitCode).toBe(0);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.themeSeed).toMatchObject({
      accent: "#1F8F8C",
      neutral: "slate",
      primary: "accent",
    });
  });

  it("names a setting it doesn't know or a value it can't use, and writes nothing", async () => {
    const dir = await initialised();
    const before = await readFile(path.join(dir, css), "utf8");
    const unknown = await kolam(["theme", "set", "brand=#2F6FB0"], { cwd: dir });
    expect(unknown.exitCode).toBe(1);
    expect(unknown.stdout).toContain(
      "There's no theme setting called brand. Use accent, neutral, primary, radius, font, sans, mono, indic, motion or look.",
    );
    const bad = await kolam(["theme", "set", "neutral=sand", "--json"], { cwd: dir });
    expect(bad.exitCode).toBe(1);
    const envelope = JSON.parse(bad.stdout);
    expect(envelope.error.code).toBe("E_VALIDATION");
    expect(envelope.error.message).toBe("neutral must be one of stone, zinc, slate, tinted.");
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("kolam");
  });

  it("refuses to replace a hand-edited custom block under --yes", async () => {
    const dir = await initialised();
    expect((await kolam(["theme", "set", "accent=#2F6FB0"], { cwd: dir })).exitCode).toBe(0);
    const file = path.join(dir, css);
    const edited = (await readFile(file, "utf8")).replace(
      "--k-accent-500: #2f6fb0;",
      "--k-accent-500: #2f6fb1;",
    );
    await writeFile(file, edited);
    const run = await kolam(["theme", "set", "accent=#4F5BD5", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "The local:custom theme block has local changes. Run kolam theme set accent=#4F5BD5 without --yes to review them.",
    );
    expect(await readFile(file, "utf8")).toBe(edited);
  });

  it("backs the CSS file and kolam.json up so kolam restore can undo it", async () => {
    const dir = await initialised();
    const before = await readFile(path.join(dir, css), "utf8");
    const run = await kolam(["theme", "set", "accent=#2F6FB0", "--json"], { cwd: dir });
    const { result } = JSON.parse(run.stdout);
    expect(result.seed.accent).toBe("#2F6FB0");
    expect(typeof result.backup).toBe("string");
    expect((await kolam(["restore"], { cwd: dir })).exitCode).toBe(0);
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("kolam");
  });
});
