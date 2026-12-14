// @vitest-environment node
import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import visualConfig from "../playwright.config";
import { componentNames } from "../src/names";
import { states } from "../src/states";
import { looks } from "../visual/looks";
import { coreComponentGroups, coreComponents, notCoreComponents } from "./core-components";

const ui = fileURLToPath(new URL("../", import.meta.url));
const src = path.join(ui, "src");
const pascal = (name: string) =>
  name.replace(/(^|-)([a-z])/g, (_, __: string, letter: string) => letter.toUpperCase());

/** Every component item in the UI package (the registry's component items), by name. */
async function componentItems(): Promise<string[]> {
  const items: string[] = [];
  for (const name of await readdir(src)) {
    if (!(await stat(path.join(src, name))).isDirectory()) continue;
    const item = JSON.parse(await readFile(path.join(src, name, "item.json"), "utf8"));
    if (item.kind === "component") items.push(item.name);
  }
  return items.sort();
}

describe("US-CMP-36 the core components", () => {
  it("lists 84 components on the nine sheets: 76 on the first eight, Icon and Illustration among them, and 8 in Chat & code, each once", () => {
    const groups = Object.entries(coreComponentGroups);
    expect(groups).toHaveLength(9);
    expect(groups.slice(0, 8).flatMap(([, names]) => names)).toHaveLength(76);
    expect(coreComponentGroups["Data display & media"]).toEqual(
      expect.arrayContaining(["icon", "illustration"]),
    );
    expect(coreComponentGroups["Chat & code"]).toHaveLength(8);
    expect(coreComponents).toHaveLength(84);
    expect(new Set(coreComponents).size).toBe(coreComponents.length);
  });

  it("matches the registry's core component items one to one", async () => {
    const registry = (await componentItems()).filter((name) => !notCoreComponents.includes(name));
    const listed = [...coreComponents].sort();
    const missing = listed.filter((name) => !registry.includes(name));
    const extra = registry.filter((name) => !listed.includes(name));
    expect(
      { missingFromRegistry: missing, notInTheList: extra },
      "core components and registry items must match one to one",
    ).toEqual({ missingFromRegistry: [], notInTheList: [] });
  });
});

describe("US-CMP-36 every core component ships a states demo", () => {
  it.each(coreComponents)("%s has a states demo, registered for the states route", async (name) => {
    const file = path.join(src, name, `${name}.states.tsx`);
    expect(existsSync(file), `${name}/${name}.states.tsx`).toBe(true);
    expect(await readFile(file, "utf8")).toMatch(
      new RegExp(`export function ${pascal(name)}States\\b`),
    );
    expect(states[name]).toBeTypeOf("function");
  });

  it("serves /states/<name> with each component in light and dark side by side", async () => {
    const app = await readFile(path.join(ui, "states", "main.tsx"), "utf8");
    expect(app).toContain('<Pane look="light"');
    expect(app).toContain('<Pane look="dark"');
  });
});

describe("US-CMP-36 the visual tests capture every states demo", () => {
  it("in light, dark and high contrast", async () => {
    expect([...looks]).toEqual(["light", "dark", "high-contrast"]);
    const visualTests = await readFile(path.join(ui, "visual", "states.visual.ts"), "utf8");
    expect(visualTests).toContain("for (const name of componentNames)");
    expect(visualTests).toContain("for (const look of looks)");
  });

  it("at the default (md) density, with reduced motion forced on", async () => {
    expect(visualConfig.use?.reducedMotion).toBe("reduce");
    expect(String(visualConfig.testMatch)).toContain("visual");
    const app = await readFile(path.join(ui, "states", "main.tsx"), "utf8");
    expect(app).toContain('data-density="default"');
  });

  it("against a committed baseline for each component and look", () => {
    const missing = componentNames.flatMap((name) =>
      looks
        .map((look) => `${name}-${look}.png`)
        .filter((shot) => !existsSync(path.join(ui, "visual", "__screenshots__", shot))),
    );
    expect(missing).toEqual([]);
  });

  it("and fails on a diff beyond the threshold", () => {
    const threshold = visualConfig.expect?.toHaveScreenshot?.maxDiffPixelRatio;
    expect(threshold).toBeGreaterThan(0);
    expect(threshold).toBeLessThanOrEqual(0.01);
  });
});
