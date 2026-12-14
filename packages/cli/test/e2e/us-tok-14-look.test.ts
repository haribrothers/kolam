import { readFile } from "node:fs/promises";
import path from "node:path";
import { builtInLook, generateLookBlock, type Look, tokens } from "@kolamui/tokens";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";
const look = (id: string) => builtInLook(tokens, id) as Look;
const read = (dir: string) => readFile(path.join(dir, css), "utf8");

async function initialised(...flags: string[]) {
  const dir = await project("next-app");
  const run = await kolam(["init", "--yes", "--no-ai", ...flags], { cwd: dir });
  expect(run.exitCode, run.stdout).toBe(0);
  return dir;
}

describe("US-TOK-14 looks from the command line", () => {
  it("writes the look with kolam init --look, after the theme block", async () => {
    const dir = await initialised("--look", "glass");
    expect((await readJson(path.join(dir, "kolam.json"))).look).toBe("glass");
    const text = (await read(dir)).replace(/\r\n/g, "\n");
    expect(text).toContain(generateLookBlock(look("glass")).trimEnd());
    expect(text.indexOf("/* kolam:look glass */")).toBeGreaterThan(
      text.indexOf("/* kolam:theme end */"),
    );
  });

  it("writes no look block without --look, and refuses an unknown one", async () => {
    const dir = await initialised();
    expect(await read(dir)).not.toContain("kolam:look");
    expect((await readJson(path.join(dir, "kolam.json"))).look).toBeUndefined();
    const other = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai", "--look", "neon", "--json"], {
      cwd: other,
    });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error.code).toBe("E_VALIDATION");
  });

  it("sets a look, prints the suggestions without a terminal, and returns them in --json", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "look=enterprise"], { cwd: dir });
    expect(run.exitCode, run.stdout).toBe(0);
    expect(run.stdout).toContain("✔ Set look to Enterprise-sharp.");
    expect(run.stdout).toContain(
      "Enterprise-sharp suggests radius none: kolam theme set radius=none",
    );
    const json = await kolam(["theme", "set", "look=glass", "--json"], { cwd: dir });
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout).result).toMatchObject({
      look: "glass",
      motionScheme: "standard",
      suggestions: [
        { setting: "motion", value: "expressive", applied: false },
        { setting: "effect", value: "specular", command: "kolam add specular", applied: false },
      ],
    });
  });

  it("exits 1 with E_VALIDATION for an unknown look and lists the looks", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "look=neon", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const { error } = JSON.parse(run.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe(
      "There's no look called neon. Use flat, glass, brutal, material or enterprise.",
    );
  });
});
