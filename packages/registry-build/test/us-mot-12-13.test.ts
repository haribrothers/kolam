import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { motionLibraryMeta } from "@kolamui/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { type EffectMeta, readEffectMeta } from "../src/effect-controls.ts";
import { writeSourceProject } from "../src/kolam-items.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
const lineArt = ["kolam-spinner", "kolam-check", "kolam-pattern"] as const;
const colorTokens = ["accent", "foreground", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];

let docs: ComponentDoc[];
let effects: EffectMeta;
let built: Awaited<ReturnType<typeof buildRegistry>>;
let work: string;
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  effects = await readEffectMeta(uiSrc, docs);
  work = await mkdtemp(path.join(tmpdir(), "kolam-line-art-"));
  const source = path.join(work, "source");
  const manifest = await writeSourceProject(uiSrc, source, new Map(), effects);
  built = await buildRegistry(manifest, { root: source, staging: true });
}, 120_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

const item = (name: string) => built.items.find((entry) => entry.name === name);
const controls = (name: string) => effects.get(name)?.controls ?? [];

describe("US-MOT-12 / US-MOT-13 / US-MOT-43 the kolam line-art effects in the registry", () => {
  it.each(lineArt)(
    "%s is a Feedback effect whose meta matches the motion-library schema",
    (name) => {
      const meta = item(name)?.meta;
      expect(meta?.family).toBe("feedback");
      expect(String(meta?.reducedMotion ?? "").length).toBeGreaterThan(0);
      expect(motionLibraryMeta.safeParse(meta).success).toBe(true);
      // The controls in the built item are the ones generated from its props schema.
      expect(meta?.controls).toEqual(controls(name));
      expect(item(name)?.packages).toContain("@kolamui/motion");
      expect(item(name)?.packages).not.toContain("three");
    },
  );

  it("gives the spinner Size (24, 40, 64), Label and Colour", () => {
    expect(controls("kolam-spinner")).toEqual([
      {
        prop: "size",
        label: "Size",
        control: "select",
        default: 40,
        options: [
          { value: 24, label: "24 px" },
          { value: 40, label: "40 px" },
          { value: 64, label: "64 px" },
        ],
      },
      { prop: "label", label: "Label", control: "text", default: "Loading", max: 40 },
      {
        prop: "color",
        label: "Colour",
        control: "color-token",
        default: "accent",
        options: colorTokens.map((value) => ({ value, label: expect.any(String) })),
      },
    ]);
  });

  it("gives the check Size and Label", () => {
    expect(controls("kolam-check").map((control) => [control.prop, control.label])).toEqual([
      ["size", "Size"],
      ["label", "Label"],
    ]);
    expect(controls("kolam-check")[1]).toMatchObject({ control: "text", default: "Done" });
  });

  it("gives the pattern Pattern, Animate, Unfinished and Line colour", () => {
    expect(controls("kolam-pattern")).toEqual([
      {
        prop: "name",
        label: "Pattern",
        control: "select",
        default: "lotus",
        options: [
          { value: "lotus", label: "Lotus" },
          { value: "sikku", label: "Sikku" },
          { value: "wave", label: "Wave" },
        ],
      },
      { prop: "animate", label: "Animate", control: "toggle", default: false },
      { prop: "unfinished", label: "Unfinished", control: "toggle", default: false },
      {
        prop: "lineColor",
        label: "Line colour",
        control: "color-token",
        default: "accent",
        options: colorTokens.map((value) => ({ value, label: expect.any(String) })),
      },
    ]);
  });

  it("installs each as one self-contained file with the kolam art inlined", () => {
    for (const name of lineArt) {
      const files = item(name)?.files ?? [];
      expect(files).toHaveLength(1);
      const content = files[0]?.content ?? "";
      expect(content).not.toMatch(/system\/(kolam|color|effect)/);
      expect(content).toContain("const kolamViewBox");
    }
  });
});
