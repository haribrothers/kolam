import { cp, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { type EffectMeta, presetPropProblems, readEffectMeta } from "../src/effect-controls.ts";
import { writeSourceProject } from "../src/kolam-items.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const uiSrc = path.join(uiRoot, "src");

let docs: ComponentDoc[];
let effects: EffectMeta;
let work: string;
let built: Awaited<ReturnType<typeof buildRegistry>>;
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  effects = await readEffectMeta(uiSrc, docs);
  work = await mkdtemp(path.join(tmpdir(), "kolam-presets-"));
  const source = path.join(work, "source");
  const manifest = await writeSourceProject(uiSrc, source, new Map(), effects);
  built = await buildRegistry(manifest, { root: source, staging: true });
}, 120_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("US-MOT-48 named presets and grouped controls from the source", () => {
  it("gives every item presets, the first of them its defaults", () => {
    expect(effects.size).toBeGreaterThanOrEqual(9);
    for (const [name, { presets }] of effects) {
      expect(presets.length, name).toBeGreaterThan(1);
      expect(presets[0]?.values, name).toEqual({});
    }
    expect(effects.get("marquee")?.presets).toEqual([
      { name: "procession", label: "Procession", values: {} },
      {
        name: "slow-train",
        label: "Slow train",
        values: { speed: "slow", gap: "lg", edges: "fade" },
      },
      {
        name: "market-day",
        label: "Market day",
        values: { speed: "fast", scrollBoost: true, gap: "sm", edges: "blur" },
      },
      {
        name: "river-bend",
        label: "River bend",
        values: { edges: "bend", gap: "sm", drag: true },
      },
    ]);
  });

  it("puts every control under a group, with a group's controls together", () => {
    for (const [name, { controls }] of effects) {
      const order = controls.map((control) => control.group);
      expect(order, name).not.toContain(undefined);
      const runs = order.filter((group, index) => group !== order[index - 1]);
      expect(runs, name).toEqual([...new Set(order)]);
    }
    expect([
      ...new Set(effects.get("pulli-field")?.controls.map((control) => control.group)),
    ]).toEqual(["Shape", "Lens", "Colour", "Movement", "Pointer", "Text"]);
  });

  it("publishes the presets and groups in the built item", () => {
    const meta = built.items.find((item) => item.name === "glow-card")?.meta;
    expect(meta?.presets).toEqual(effects.get("glow-card")?.presets);
    expect(meta?.controls).toEqual(effects.get("glow-card")?.controls);
  });

  it("installs the presets inside the item's own file, with any engines beside it", () => {
    for (const name of effects.keys()) {
      const files = built.items.find((item) => item.name === name)?.files ?? [];
      const content = files[0]?.content ?? "";
      const engines = files.slice(1).map((file) => file.path);
      if (engines.length > 0) expect(engines[0], name).toBe(`${name}.engine.ts`);
      // An item that splits its engine names each part after itself.
      for (const part of engines.slice(1)) expect(part, name).toMatch(/^[a-z-]+\.engine\.ts$/);
      for (const part of engines.slice(1)) expect(part.startsWith(`${name}-`), part).toBe(true);
      expect(content, name).toContain("const withPreset");
      expect(content, name).toMatch(/export const \w+Presets = \{/);
      // Only an engine is fetched by a relative path, when the item is first seen.
      expect(content, name).not.toMatch(/from "\.\//);
      // Parts that share code keep it in the first one, which the component may not fetch itself.
      const fetched = new RegExp(`import\\("\\./${name}(-[a-z]+)*\\.engine"\\)`).test(content);
      expect(fetched, name).toBe(engines.length > 0);
    }
  });

  it("reads the defaults of a component that takes its props apart with a preset", () => {
    const props = docs.find((doc) => doc.name === "glow-card")?.props ?? [];
    expect(props.find((prop) => prop.name === "glowSize")?.default).toBe("60");
    expect(props.find((prop) => prop.name === "preset")).toMatchObject({
      type: expect.stringMatching(/^"lamp" \| "ember" \| "moonrise" \| /),
      default: '"lamp"',
    });
  });

  it("reports a preset prop that doesn't match the presets", () => {
    const preset = (name: string) => ({ name, label: name, values: {} });
    const prop = { name: "preset", type: '"a" | "b"', default: '"b"', required: false };
    expect(presetPropProblems([preset("a"), preset("c")], [prop])).toEqual([
      "preset: the prop takes a, b, not a, c.",
      'preset: the prop\'s default must be the first preset, "a".',
    ]);
    expect(presetPropProblems([preset("a")], [])).toEqual(["the component has no preset prop."]);
  });

  it("fails the build, naming the item, when it has no presets", async () => {
    const root = path.join(work, "ui");
    await cp(path.join(uiRoot, "system"), path.join(root, "system"), { recursive: true });
    for (const name of ["marquee", "typewriter"]) {
      await cp(path.join(uiSrc, name), path.join(root, "src", name), { recursive: true });
    }
    await symlink(path.join(uiRoot, "node_modules"), path.join(root, "node_modules"));
    await rm(path.join(root, "src/marquee/presets.ts"));
    await writeFile(
      path.join(root, "src/typewriter/presets.ts"),
      'export const typewriterPresets = { letter: {}, "slow-hand": { speed: "snail" } };\n',
    );
    const failure = readEffectMeta(path.join(root, "src"), docs);
    await expect(failure).rejects.toThrow(/marquee: an effect needs meta\.presets/);
    await expect(failure).rejects.toThrow(
      /typewriter: preset slow-hand: speed can't be "snail"\.[\s\S]*typewriter: preset: the prop takes/,
    );
  }, 60_000);
});
