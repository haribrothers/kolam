import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { generateThemeBlock, tokens } from "@kolamui/tokens";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context";
import { createOutput } from "../output";

const answers: unknown[] = [];
const asked: { message: string; initialValue?: unknown }[] = [];

vi.mock("@clack/prompts", () => ({
  confirm: (options: { message: string; initialValue?: unknown }) => {
    asked.push(options);
    return Promise.resolve(answers.shift());
  },
  isCancel: () => false,
}));

const { themeAdd } = await import("./theme");

let dir: string;
let printed: string;
const css = "src/app/globals.css";

/** A terminal session: prompts are allowed and nothing passes --yes. */
function interactive(): Context {
  printed = "";
  return {
    cwd: dir,
    options: {},
    out: createOutput({ json: false, stdout: { write: (text: string) => (printed += text) } }),
    env: {},
    interactive: true,
    version: "1.0.0",
  };
}

beforeEach(async () => {
  answers.length = 0;
  asked.length = 0;
  dir = await mkdtemp(path.join(tmpdir(), "kolam-theme-"));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ primitives: "base-ui", theme: "kolam", tailwind: { css } }),
  );
  // The theme's fonts are installed, so nothing calls a package manager.
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({
      dependencies: { "@fontsource-variable/geist": "^5", "@fontsource-variable/geist-mono": "^5" },
    }),
  );
  const block = generateThemeBlock(tokens, { theme: "kolam", style: "flat" }).replace(
    "--k-vermilion-500: #E0502A;",
    "--k-vermilion-500: #D04020;",
  );
  await mkdir(path.join(dir, "src/app"), { recursive: true });
  await writeFile(path.join(dir, css), `@import "tailwindcss";\n${block}`);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("US-TOK-05 kolam theme add over a hand-edited block", () => {
  it("shows the diff of the block and asks before replacing it", async () => {
    answers.push(true);
    await themeAdd(interactive(), {}, ["turmeric"]);
    expect(printed).toContain("! The kolam theme block has local changes.");
    expect(printed).toContain("--k-vermilion-500: #E0502A;");
    expect(printed).toContain("--k-vermilion-500: #D04020;");
    expect(asked).toEqual([{ message: "Replace the kolam theme block?", initialValue: false }]);
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after).toContain("/* kolam:theme turmeric */");
    expect(after).not.toContain("#D04020");
    expect(JSON.parse(await readFile(path.join(dir, "kolam.json"), "utf8")).theme).toBe("turmeric");
  });

  it("writes nothing when the answer is no", async () => {
    answers.push(false);
    const before = await readFile(path.join(dir, css), "utf8");
    await expect(themeAdd(interactive(), {}, ["turmeric"])).rejects.toMatchObject({
      code: "E_CONFIRM_REQUIRED",
    });
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
    expect(JSON.parse(await readFile(path.join(dir, "kolam.json"), "utf8")).theme).toBe("kolam");
  });
});
