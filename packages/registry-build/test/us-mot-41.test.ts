import { cp, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry, isKolamError } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { componentMarkdown } from "../src/component-markdown.ts";
import {
  controlProblems,
  controlsFromSchema,
  type EffectMeta,
  readEffectMeta,
} from "../src/effect-controls.ts";
import { inlineSystem } from "../src/inline-styles.ts";
import { writeSourceProject } from "../src/kolam-items.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const uiSrc = path.join(uiRoot, "src");
const colorTokens = ["accent", "foreground", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];

let docs: ComponentDoc[];
let effects: EffectMeta;
let work: string;
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  effects = await readEffectMeta(uiSrc, docs);
  work = await mkdtemp(path.join(tmpdir(), "kolam-effect-controls-"));
}, 60_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

/** A copy of the UI package with only the given folders, to change freely. */
async function uiCopy(names: string[]): Promise<string> {
  const root = await mkdtemp(path.join(work, "ui-"));
  await cp(path.join(uiRoot, "system"), path.join(root, "system"), { recursive: true });
  for (const name of names) {
    await cp(path.join(uiSrc, name), path.join(root, "src", name), { recursive: true });
  }
  await symlink(path.join(uiRoot, "node_modules"), path.join(root, "node_modules"));
  return path.join(root, "src");
}

const labels = (name: string) => effects.get(name)?.controls.map((control) => control.label);

describe("US-MOT-41 effect controls from the props schema", () => {
  it("gives each phase-3 effect its own controls", () => {
    expect([...effects.keys()]).toEqual(
      expect.arrayContaining([
        "glow-card",
        "kolam-check",
        "kolam-pattern",
        "kolam-spinner",
        "marquee",
        "number-roll",
        "pulli-field",
        "text-shimmer",
        "typewriter",
      ]),
    );
    expect(labels("pulli-field")).toEqual([
      "Lens",
      "Shape",
      "Columns",
      "Rows",
      "Dot size",
      "Dot gap",
      "Arrangement",
      "Lens size",
      "Lens strength",
      "Twist",
      "Glow",
      "Glow size",
      "Dot colour",
      "Crest colour",
      "Colour 1",
      "Colour 2",
      "Glow colour",
      "Colour angle",
      "Rest opacity",
      "Effect",
      "Wave speed",
      "Wave height",
      "Sparkle",
      "Paused",
      "Hold to zoom",
      "Click ripple",
      "Quiet zone",
      "Quiet padding",
      "Quiet feather",
      "Quiet shape",
    ]);
    expect(labels("marquee")).toEqual([
      "Speed",
      "Reverse",
      "Scroll boost",
      "Drag",
      "Gap",
      "Edges",
      "Bend",
      "Shape",
      "Reach",
      "Colour fringe",
    ]);
    expect(labels("glow-card")).toEqual([
      "Light",
      "Glow size",
      "Intensity",
      "Dot shape",
      "Dot size",
      "Dot gap",
      "Middle fade",
      "Glow colour",
      "Colour 1",
      "Colour 2",
      "Colour 3",
      "Trigger",
      "From",
      "Spread time",
      "Twinkle",
      "Swell",
      "Click effect",
    ]);
    expect(labels("text-shimmer")).toEqual(["Text", "Element", "Speed"]);
    expect(labels("number-roll")).toEqual(["Value", "Start from", "Format", "Locale"]);
    expect(labels("typewriter")).toEqual(["Text", "Element", "Speed", "Caret"]);
  });

  it("never makes an accessibility prop such as label a control, except a spoken status", () => {
    // The kolam spinner and check say what is loading or what finished: their label is the
    // message itself, so their playgrounds set it.
    // So do kolam status and the pulli loader; slide to confirm's label is the words on its track.
    const spoken = new Set([
      "kolam-spinner",
      "kolam-check",
      "kolam-status",
      "pulli-loader",
      "slide-to-confirm",
    ]);
    for (const [name, { controls }] of effects) {
      for (const control of controls) {
        const pattern = spoken.has(name)
          ? /^(aria-.*|role|tabIndex)$/
          : /^(label|aria-.*|role|tabIndex)$/;
        expect(control.prop, name).not.toMatch(pattern);
      }
    }
  });

  it("offers theme colour tokens only, never a raw colour", () => {
    for (const [name, { controls }] of effects) {
      for (const control of controls) {
        if (control.control !== "color-token") continue;
        // What rests in the background may also take a quiet neutral, or no colour at all, before the
        // theme colours.
        const values = control.options.map((option) => option.value);
        const neutrals = values.slice(0, -colorTokens.length);
        expect(values.slice(neutrals.length), name).toEqual([...colorTokens]);
        for (const neutral of neutrals) {
          expect(
            [
              "none",
              "transparent",
              "accent-subtle",
              "border",
              "faint-foreground",
              "muted-foreground",
              // What cards far back and corners fade into: the page itself.
              // Pulli reveal's paper is the page's own ground.
              "background",
              // The dark the theme keeps behind pictures, which a dome of them fades into.
              "media-ground",
              // Slide to confirm's track, handle and outcome colours are surfaces with text of
              // their own on them.
              "muted",
              "primary",
              "success",
              "danger",
              "success-subtle",
              "danger-subtle",
            ],
            name,
          ).toContain(neutral);
        }
        expect(control.options.map((option) => option.label).slice(neutrals.length)).toEqual([
          "Accent",
          "Foreground",
          "Chart 1",
          "Chart 2",
          "Chart 3",
          "Chart 4",
          "Chart 5",
        ]);
      }
    }
  });

  it("matches each control's default to the prop's own default", () => {
    expect(effects.get("glow-card")?.controls[2]).toEqual({
      prop: "intensity",
      label: "Intensity",
      group: "Look",
      control: "slider",
      default: 0.2,
      min: 0.1,
      max: 0.35,
      step: 0.05,
    });
    expect(effects.get("marquee")?.controls[0]).toMatchObject({
      prop: "speed",
      control: "select",
      default: "normal",
    });
  });

  it("gives pulli-field a Dot size slider and a Dot colour that starts at the faint colour", () => {
    const pulli = effects.get("pulli-field")?.controls ?? [];
    expect(pulli.find((control) => control.prop === "dotSize")).toEqual({
      prop: "dotSize",
      label: "Dot size",
      group: "Shape",
      control: "slider",
      default: 6,
      min: 2,
      max: 12,
      step: 1,
      unit: "px",
    });
    expect(pulli.find((control) => control.prop === "dotColor")).toMatchObject({
      prop: "dotColor",
      label: "Dot colour",
      control: "color-token",
      default: "faint-foreground",
      options: [
        { value: "faint-foreground", label: "Faint foreground" },
        { value: "muted-foreground", label: "Muted foreground" },
        { value: "border", label: "Border" },
        { value: "accent", label: "Accent" },
        { value: "foreground", label: "Foreground" },
        { value: "chart-1", label: "Chart 1" },
        { value: "chart-2", label: "Chart 2" },
        { value: "chart-3", label: "Chart 3" },
        { value: "chart-4", label: "Chart 4" },
        { value: "chart-5", label: "Chart 5" },
      ],
    });
  });

  it("lets a colour control offer a few named tokens before the theme colour tokens", () => {
    const options = (values: string[]) => values.map((value) => ({ value, label: value }));
    const dot = (values: string[]) => ({
      prop: "dot",
      label: "Dot",
      control: "color-token" as const,
      default: "border",
      options: options(values),
    });
    const props = [
      {
        name: "dot",
        type: '"border" | ColorToken | CssColor',
        default: '"border"',
        required: false,
      },
    ];
    expect(controlProblems([dot(["border", ...colorTokens])], props, colorTokens)).toEqual([]);
    expect(controlProblems([dot(["border", "accent"])], props, colorTokens)).toEqual([
      "dot: its colours must be border, then the theme colour tokens.",
    ]);
    expect(
      controlProblems(
        [dot(["border", ...colorTokens])],
        [{ ...props[0], type: '"border" | ColorToken' } as (typeof props)[number]],
        colorTokens,
      ),
    ).toEqual([
      'dot: a colour control sets a ColorToken | CssColor prop, not "border" | ColorToken.',
    ]);
  });

  it("turns numbers, sets of values, booleans, strings and colour tokens into controls", () => {
    const schema = z.object({
      size: z.number().int().min(30).max(90).default(60).meta({ label: "Size", unit: "%" }),
      gap: z
        .enum(["sm", "md"])
        .default("md")
        .meta({ label: "Gap", optionLabels: { sm: "Small" } }),
      fade: z.boolean().default(false).meta({ label: "Fade" }),
      text: z.string().max(40).default("Hi").meta({ label: "Text" }),
      tint: z
        .enum(["accent", "chart-1"])
        .default("accent")
        .meta({ label: "Tint", control: "color-token" }),
    });
    expect(controlsFromSchema(schema)).toEqual([
      {
        prop: "size",
        label: "Size",
        control: "slider",
        default: 60,
        min: 30,
        max: 90,
        step: 1,
        unit: "%",
      },
      {
        prop: "gap",
        label: "Gap",
        control: "select",
        default: "md",
        options: [
          { value: "sm", label: "Small" },
          { value: "md", label: "Md" },
        ],
      },
      { prop: "fade", label: "Fade", control: "toggle", default: false },
      { prop: "text", label: "Text", control: "text", default: "Hi", max: 40 },
      {
        prop: "tint",
        label: "Tint",
        control: "color-token",
        default: "accent",
        options: [
          { value: "accent", label: "Accent" },
          { value: "chart-1", label: "Chart 1" },
        ],
      },
    ]);
  });

  it("refuses a prop with no label, no default or no range", () => {
    const schema = z.object({
      a: z.number().default(1),
      b: z.number().min(0).max(4).meta({ label: "B" }),
      c: z.number().default(2).meta({ label: "C" }),
    });
    expect(() => controlsFromSchema(schema)).toThrow(
      /a: needs a label[\s\S]*b: needs a default[\s\S]*c: a number needs a min and a max/,
    );
  });

  it("reports where controls and props drift apart", () => {
    const props = [
      { name: "speed", type: '"slow" | "normal" | "fast"', default: '"normal"', required: false },
      { name: "glow", type: "ColorToken | CssColor", default: '"accent"', required: false },
    ];
    const problems = controlProblems(
      [
        {
          prop: "speed",
          label: "Speed",
          control: "select",
          default: "fast",
          options: [
            { value: "normal", label: "Normal" },
            { value: "fast", label: "Fast" },
            { value: "turbo", label: "Turbo" },
          ],
        },
        { prop: "glow", label: "Glow", control: "slider", default: 1, min: 0, max: 2, step: 1 },
        { prop: "gone", label: "Gone", control: "toggle", default: false },
      ],
      props,
      colorTokens,
    );
    expect(problems).toEqual([
      'speed: the control\'s default "fast" isn\'t the prop\'s default "normal".',
      'speed: the type "slow" | "normal" | "fast" doesn\'t take turbo.',
      "glow: the control's default 1 isn't the prop's default \"accent\".",
      "glow: a slider can't set a ColorToken | CssColor.",
      "gone: the component has no such prop.",
    ]);
  });

  it("fails the build, naming the effect, when it has no controls or reduced-motion form", async () => {
    const src = await uiCopy(["marquee", "typewriter"]);
    await rm(path.join(src, "marquee", "controls.ts"));
    const file = path.join(src, "typewriter", "item.json");
    const item = JSON.parse(await readFile(file, "utf8")) as { meta: Record<string, unknown> };
    delete item.meta.reducedMotion;
    delete item.meta.family;
    await writeFile(file, JSON.stringify(item));
    const failure = readEffectMeta(src, docs);
    await expect(failure).rejects.toThrow(/marquee: an effect needs meta\.controls/);
    await expect(failure).rejects.toThrow(
      /typewriter: an effect needs meta\.family, meta\.reducedMotion/,
    );
  }, 60_000);

  it("fails the registry build for an effect item missing meta.controls", async () => {
    const source = path.join(work, "source");
    // Without the generated controls, each effect has a family but no controls.
    const manifest = await writeSourceProject(uiSrc, source, new Map());
    const error = await buildRegistry(manifest, { root: source, staging: true }).then(
      () => undefined,
      (reason: unknown) => reason,
    );
    expect(isKolamError(error)).toBe(true);
    const messages = isKolamError(error) ? (error.fields ?? []).map((f) => f.message) : [];
    expect(messages).toContain(
      "marquee is a motion-library item but has no meta.controls, meta.presets. Add its family, tags, reduced-motion form, controls and presets.",
    );
  }, 60_000);

  it("publishes the controls in each effect's built item", async () => {
    const source = path.join(work, "source-with-controls");
    const manifest = await writeSourceProject(uiSrc, source, new Map(), effects);
    const result = await buildRegistry(manifest, { root: source, staging: true });
    const marquee = result.items.find((item) => item.name === "marquee");
    expect(marquee?.meta?.controls).toEqual(effects.get("marquee")?.controls);
    expect(marquee?.meta?.reducedMotion).toBe(
      "The items stand still, side by side, and don't scroll.",
    );
    expect(result.items.find((item) => item.name === "button")?.meta?.controls).toBeUndefined();
  }, 60_000);

  it("writes an effect page's Markdown with its reduced-motion form and no examples", () => {
    const marquee = docs.find((doc) => doc.name === "marquee") as ComponentDoc;
    const markdown = componentMarkdown(marquee);
    expect(markdown).toContain("## Reduced motion\n\nThe items stand still");
    expect(markdown).not.toContain("## Examples");
    expect(componentMarkdown(docs.find((doc) => doc.name === "dialog") as ComponentDoc)).toContain(
      "## Examples",
    );
  });

  it("inlines the shared colour type into an effect, still exported", () => {
    const source = [
      'import { type ColorToken, tokenColor } from "../../system/color";',
      "",
      "export const glow = (token: ColorToken) => tokenColor(token);",
    ].join("\n");
    const system = {
      color: [
        'export const colorTokens = ["accent"] as const;',
        "export type ColorToken = (typeof colorTokens)[number];",
        'export const tokenColor = (token: ColorToken): string => "var(--" + token + ")";',
      ].join("\n"),
    };
    const inlined = inlineSystem(source, system);
    expect(inlined).toContain('const colorTokens = ["accent"] as const;');
    expect(inlined).toContain("export type ColorToken = (typeof colorTokens)[number];");
    expect(inlined).toContain("const tokenColor = (token: ColorToken)");
    expect(inlined).not.toContain("export const tokenColor");
  });
});
