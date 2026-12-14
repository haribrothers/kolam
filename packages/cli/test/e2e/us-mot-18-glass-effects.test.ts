import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

/** Kolam's own glass effects, as they are in the UI package. */
const ui = (file: string) =>
  readFile(fileURLToPath(new URL(`../../../ui/${file}`, import.meta.url)), "utf8");

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const cssPath = "src/app/globals.css";
const read = (dir: string, file: string) => readFile(path.join(dir, file), "utf8");

async function liquidGlass(): Promise<TestItem> {
  return {
    name: "liquid-glass",
    kind: "effect",
    title: "Liquid glass",
    packages: ["@kolamui/motion"],
    targets: ["dialog-content", "select-popup"],
    engines: ["chromium"],
    reducedMotion: "Refraction doesn't move, so it stays on.",
    files: { "registry/effects/liquid-glass.ts": await ui("effects/liquid-glass/liquid-glass.ts") },
  };
}

async function specular(): Promise<TestItem> {
  return {
    name: "specular",
    kind: "effect",
    title: "Specular",
    packages: ["@kolamui/motion"],
    targets: ["dialog-content", "select-popup", "card"],
    reducedMotion: "The light stays still at the top-left edge.",
    files: {
      "registry/effects/specular.ts": await ui("effects/specular/specular.ts"),
      "registry/effects/specular.css": await ui("effects/specular/specular.css"),
    },
  };
}

async function setUp(items: TestItem[]) {
  const server = await registry(items);
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: cssPath }, rsc: true }),
  );
  return { dir, env: { KOLAM_REGISTRY_URL: server.url } };
}

describe("US-MOT-18 kolam add liquid-glass and specular", () => {
  it("writes lib/effects/liquid-glass.ts alone, imports no CSS and says how to turn it on", async () => {
    const { dir, env } = await setUp([await liquidGlass()]);
    const before = await read(dir, cssPath);
    const run = await kolam(["add", "liquid-glass"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.trim().split("\n");
    expect(lines).toContain("✔ liquid-glass — 1 file");
    expect(lines.at(-1)).toBe(
      "Pass liquidGlass to ThemeProvider: <ThemeProvider effects={[liquidGlass]}>.",
    );
    expect(await read(dir, "src/lib/effects/liquid-glass.ts")).toBe(
      `"use client";\n\n${await ui("effects/liquid-glass/liquid-glass.ts")}`,
    );
    expect(await exists(path.join(dir, "src/lib/effects/liquid-glass.css"))).toBe(false);
    expect(await read(dir, cssPath)).toBe(before);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items["liquid-glass"].files)).toEqual([
      "src/lib/effects/liquid-glass.ts",
    ]);
  });

  it("writes lib/effects/specular.ts and its CSS, and imports the CSS", async () => {
    const { dir, env } = await setUp([await specular()]);
    const run = await kolam(["add", "specular"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.trim().split("\n");
    expect(lines).toContain("✔ specular — 2 files");
    expect(lines).toContain("✔ src/app/globals.css imports ../lib/effects/specular.css");
    expect(lines.at(-1)).toBe(
      "Pass specular to ThemeProvider: <ThemeProvider effects={[specular]}>.",
    );
    expect(await read(dir, "src/lib/effects/specular.css")).toBe(
      await ui("effects/specular/specular.css"),
    );
    expect(await read(dir, cssPath)).toContain('@import "../lib/effects/specular.css";');
  });

  it("adds both in one go, and kolam remove takes both out again", async () => {
    const { dir, env } = await setUp([await liquidGlass(), await specular()]);
    const before = await read(dir, cssPath);
    expect((await kolam(["add", "liquid-glass", "specular"], { cwd: dir, env })).exitCode).toBe(0);
    expect(await exists(path.join(dir, "src/lib/effects/liquid-glass.ts"))).toBe(true);
    expect(await exists(path.join(dir, "src/lib/effects/specular.ts"))).toBe(true);
    const removed = await kolam(["remove", "liquid-glass", "specular", "--yes"], {
      cwd: dir,
      env,
    });
    expect(removed.exitCode).toBe(0);
    expect(await exists(path.join(dir, "src/lib/effects/liquid-glass.ts"))).toBe(false);
    expect(await exists(path.join(dir, "src/lib/effects/specular.css"))).toBe(false);
    expect(await read(dir, cssPath)).toBe(before);
  });
});

describe("US-MOT-18 kolam check", () => {
  const warning = (effect: string, slot: string) =>
    `! Effect ${effect} looks for data-slot="${slot}", and no component in this project has it, so it does nothing. Add the component, or take ${effect} out of ThemeProvider.`;

  it("warns about liquid-glass when the project has neither a dialog nor a Select", async () => {
    const { dir, env } = await setUp([await liquidGlass()]);
    await kolam(["add", "liquid-glass"], { cwd: dir, env });
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim().split("\n")).toEqual([
      warning("liquid-glass", "dialog-content"),
      warning("liquid-glass", "select-popup"),
      "Nothing to fix. 2 warnings to look at.",
    ]);
    expect(run.exitCode).toBe(0);
  });

  it("passes once one of the slots it looks for is in the project", async () => {
    const { dir, env } = await setUp([await liquidGlass(), await specular()]);
    await kolam(["add", "liquid-glass", "specular"], { cwd: dir, env });
    await writeFile(
      path.join(dir, "src/app/confirm.tsx"),
      'export const Confirm = () => <div role="dialog" data-slot="dialog-content">Sure?</div>;\n',
    );
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe("✔ 2 effects in src/lib/effects: nothing to fix");
  });

  it("counts a card for specular", async () => {
    const { dir, env } = await setUp([await specular()]);
    await kolam(["add", "specular"], { cwd: dir, env });
    await writeFile(
      path.join(dir, "src/app/plan.tsx"),
      'export const Plan = () => <div data-slot="card">Team</div>;\n',
    );
    const run = await kolam(["check"], { cwd: dir });
    expect(run.stdout.trim()).toBe("✔ 1 effect in src/lib/effects: nothing to fix");
  });
});
