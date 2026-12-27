import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  buildRegistry,
  checkRegistry,
  directoryFiles,
  isKolamError,
  itemControls,
  itemPresets,
  itemResult,
  type KolamError,
} from "./index";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kolam-motion-"));
  await mkdir(path.join(dir, "registry/ui"), { recursive: true });
  await writeFile(path.join(dir, "registry/ui/marquee.tsx"), "export const a = 1;\n");
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const controls = [
  {
    prop: "speed",
    label: "Speed",
    group: "Movement",
    control: "select",
    default: "normal",
    options: [
      { value: "slow", label: "Slow" },
      { value: "normal", label: "Normal" },
      { value: "fast", label: "Fast" },
    ],
  },
  { prop: "reverse", label: "Reverse", group: "Movement", control: "toggle", default: false },
];

const slider = { control: "slider", default: 16, min: 0, max: 96, step: 4, group: "Text" };
const select = (values: string[]) => ({
  control: "select",
  default: values[0],
  options: values.map((value) => ({ value, label: value })),
  group: "Text",
});
/** The four controls of a background's quiet zone. */
const quietZone = [
  { prop: "quietZone", label: "Quiet zone", ...select(["soft", "clear", "off"]) },
  { prop: "quietPadding", label: "Quiet padding", ...slider },
  { prop: "quietFeather", label: "Quiet feather", ...slider },
  { prop: "quietShape", label: "Quiet shape", ...select(["ellipse", "box"]) },
];

const presets = [
  { name: "procession", label: "Procession", values: {} },
  { name: "slow-train", label: "Slow train", values: { speed: "slow" } },
];

const motionMeta = {
  family: "carousels",
  tags: [],
  reducedMotion: "It stops on its still frame.",
  controls,
  presets,
};

const manifest = (meta: Record<string, unknown>) => ({
  name: "acme",
  items: [
    {
      name: "marquee",
      kind: "component",
      version: "0.1.0",
      title: "Marquee",
      files: ["registry/ui/marquee.tsx"],
      meta,
    },
  ],
});

async function messages(meta: Record<string, unknown>): Promise<string[]> {
  try {
    await buildRegistry(manifest(meta), { root: dir });
  } catch (error) {
    if (isKolamError(error)) return (error as KolamError).fields?.map((f) => f.message) ?? [];
    throw error;
  }
  return [];
}

describe("motion-library items in kolam build", () => {
  it("builds an item with its family, tags, reduced-motion form and controls", async () => {
    const result = await buildRegistry(manifest(motionMeta), { root: dir });
    expect(result.items[0]?.meta?.controls).toEqual(controls);
  });

  it("fails an effect that has a family but no controls or reduced-motion form", async () => {
    expect(await messages({ family: "carousels", tags: [] })).toEqual([
      "marquee is a motion-library item but has no meta.reducedMotion, meta.controls, meta.presets. Add its family, tags, reduced-motion form, controls and presets.",
    ]);
  });

  it("fails an effect with controls but no family", async () => {
    const { family: _family, ...rest } = motionMeta;
    expect(await messages(rest)).toEqual([
      "marquee is a motion-library item but has no meta.family. Add its family, tags, reduced-motion form, controls and presets.",
    ]);
  });

  it("fails a background without a group", async () => {
    const background = {
      ...motionMeta,
      family: "backgrounds",
      controls: [...controls, ...quietZone],
      drawsMoments: true,
    };
    expect(await messages(background)).toEqual([
      "marquee meta.group: A background needs a group: dots-grids, light-colour, shaders, kolam-originals.",
    ]);
    expect(await messages({ ...background, group: "dots-grids" })).toEqual([]);
  });

  it("fails a colour control that offers a raw colour", async () => {
    const found = await messages({
      ...motionMeta,
      controls: [
        {
          prop: "glow",
          label: "Glow colour",
          group: "Colour",
          control: "color-token",
          default: "#ff6600",
          options: [{ value: "#ff6600", label: "Orange" }],
        },
      ],
      presets: [presets[0]],
    });
    expect(found.length).toBeGreaterThan(0);
    expect(found.join("\n")).toContain("never a raw colour");
  });

  it("leaves items that aren't in the motion library alone", async () => {
    expect(await messages({ category: "forms" })).toEqual([]);
  });
});

describe("kolam_get_item controls", () => {
  it("returns an effect's controls from meta.controls, and null for other items", () => {
    const item = {
      name: "marquee",
      kind: "component" as const,
      version: "0.1.0",
      title: "Marquee",
      status: "stable" as const,
      files: [],
      meta: motionMeta,
    };
    const placement = { id: "marquee", registry: "kolam", packages: [], files: [], docs: null };
    expect(itemResult(item, placement).controls).toEqual(controls);
    expect(itemResult({ ...item, meta: { category: "forms" } }, placement).controls).toBeNull();
  });

  it("leaves out a malformed control", () => {
    expect(itemControls({ controls: [controls[1], { prop: "x" }] })).toEqual([controls[1]]);
  });
});

describe("US-MOT-48 named presets in kolam build and kolam_get_item", () => {
  it("builds an item with its presets and each control's group", async () => {
    const grouped = controls.map((control) => ({ ...control, group: "Movement" }));
    const result = await buildRegistry(manifest({ ...motionMeta, controls: grouped }), {
      root: dir,
    });
    expect(result.items[0]?.meta?.presets).toEqual(presets);
    expect(result.items[0]?.meta?.controls).toEqual(grouped);
  });

  it("fails an item without presets, or with one its controls can't show", async () => {
    const { presets: _presets, ...rest } = motionMeta;
    expect(await messages(rest)).toEqual([
      "marquee is a motion-library item but has no meta.presets. Add its family, tags, reduced-motion form, controls and presets.",
    ]);
    const turbo = { name: "turbo", label: "Turbo", values: { speed: "turbo" } };
    expect(await messages({ ...motionMeta, presets: [presets[0], turbo] })).toEqual([
      'marquee meta.presets: preset turbo: speed can\'t be "turbo".',
    ]);
  });

  it("returns an item's presets and groups to agents, and null for other items", () => {
    const item = {
      name: "marquee",
      kind: "component" as const,
      version: "0.1.0",
      title: "Marquee",
      status: "stable" as const,
      files: [],
      meta: { ...motionMeta, controls: [{ ...controls[1], group: "Movement" }] },
    };
    const placement = { id: "marquee", registry: "kolam", packages: [], files: [], docs: null };
    expect(itemResult(item, placement).presets).toEqual(presets);
    expect(itemResult(item, placement).controls?.[0]?.group).toBe("Movement");
    expect(itemPresets({ category: "forms" })).toBeNull();
    expect(itemPresets({ presets: [presets[1], { name: "No" }] })).toEqual([presets[1]]);
  });
});

describe("US-MOT-43 the motion library's rules in kolam build and kolam check", () => {
  /** The raw values a build finds in one file of an item, as check reports them. */
  const raw = async (kind: "component" | "effect", source: string) => {
    const folder = kind === "effect" ? "registry/effects" : "registry/ui";
    await mkdir(path.join(dir, folder), { recursive: true });
    await writeFile(path.join(dir, `${folder}/marquee.ts`), source);
    const item = {
      name: "marquee",
      kind,
      version: "0.1.0",
      title: "Marquee",
      files: [`${folder}/marquee.ts`],
      ...(kind === "effect" ? { targets: ["button"], reducedMotion: "Nothing plays." } : {}),
      meta:
        kind === "effect"
          ? { family: "component-effects", tags: [], reducedMotion: "Nothing plays.", controls: [] }
          : motionMeta,
    };
    const result = await checkRegistry({ name: "acme", items: [item] }, directoryFiles(dir));
    return result.rawValues.map((value) => `${value.kind} ${value.text}`);
  };

  it.each(["component", "effect"] as const)(
    "finds raw colours, durations and shadows in a motion item of kind %s",
    async (kind) => {
      expect(
        await raw(
          kind,
          [
            'const a = "text-[#ff6600]";',
            'const b = { transition: "opacity 200ms" };',
            'const c = "animation: turn 3s linear infinite";',
            'const d = "[animation:turn_1.5s_linear]";',
            'const e = { boxShadow: "0 4px 8px black" };',
          ].join("\n"),
        ),
      ).toEqual([
        "colour #ff6600",
        "duration 200ms",
        "duration 3s",
        "duration 1.5s",
        'shadow boxShadow: "0 4px 8px black',
      ]);
    },
  );

  it("lets tokens through, a time in plain words, and a colour the item's user passes in", async () => {
    expect(
      await raw(
        "component",
        [
          "export const glow = (color: string) => ({ color, boxShadow: `var(--shadow-overlay)` });",
          'const a = "animation: turn var(--duration-loop) linear infinite; animation-delay: 0s";',
          'const b = "It rests for 3s between turns";',
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("fails an item that imports three at the top, and lets a dynamic import through", async () => {
    const build = async (source: string) => {
      await writeFile(path.join(dir, "registry/ui/marquee.tsx"), source);
      const base = manifest(motionMeta);
      const items = base.items.map((item) => ({ ...item, packages: ["three"] }));
      try {
        await buildRegistry({ ...base, items }, { root: dir });
      } catch (error) {
        if (isKolamError(error)) return (error as KolamError).fields?.map((f) => f.message) ?? [];
        throw error;
      }
      return [];
    };
    for (const source of [
      'import * as THREE from "three";\n',
      'import {\n  Scene,\n  Mesh,\n} from "three";\n',
      'import { OrbitControls } from "three/addons/controls/OrbitControls.js";\n',
    ]) {
      expect((await build(source)).join(), source).toContain("imports three at the top");
    }
    expect(
      await build(
        'import type { Scene } from "three";\nexport const load = () => import("three");\n',
      ),
    ).toEqual([]);
  });
});
