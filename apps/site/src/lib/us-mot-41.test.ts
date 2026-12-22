import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { EffectControl } from "@kolamui/schema";
import { describe, expect, it } from "vitest";
import { componentPagesFor } from "./components/page-data";
import { effectTags, reducedMotionLine, relatedEffects } from "./effect-page";
import { effectCodeSource } from "./effect-samples";
import { galleryEffects } from "./effects-gallery";
import {
  componentName,
  jsxProp,
  playgroundCode,
  shareAddress,
  shareComment,
} from "./live-playground/code";
import {
  changedControls,
  defaultValues,
  parseValue,
  queryFor,
  sliderLabel,
  valuesFromQuery,
} from "./live-playground/controls";
import { defaultView, stageScopes, stageTheme } from "./live-playground/view";
import { libraryFamilyLabel, libraryPages } from "./motion-library";

const marquee: EffectControl[] = [
  {
    prop: "speed",
    label: "Speed",
    control: "select",
    default: "normal",
    options: [
      { value: "slow", label: "Slow" },
      { value: "normal", label: "Normal" },
      { value: "fast", label: "Fast" },
    ],
  },
  { prop: "reverse", label: "Reverse", control: "toggle", default: false },
  {
    prop: "gap",
    label: "Gap",
    control: "select",
    default: "md",
    options: [
      { value: "sm", label: "Small" },
      { value: "md", label: "Medium" },
      { value: "lg", label: "Large" },
    ],
  },
  {
    prop: "edges",
    label: "Edges",
    control: "select",
    default: "none",
    options: [
      { value: "none", label: "None" },
      { value: "fade", label: "Fade" },
    ],
  },
];

const slider: EffectControl = {
  prop: "intensity",
  label: "Intensity",
  control: "slider",
  default: 0.2,
  min: 0.1,
  max: 0.35,
  step: 0.05,
};
const glowSize: EffectControl = {
  prop: "glowSize",
  label: "Glow size",
  control: "slider",
  default: 60,
  min: 30,
  max: 90,
  step: 1,
  unit: "%",
};
const text: EffectControl = {
  prop: "children",
  label: "Text",
  control: "text",
  default: "Ship faster",
  max: 60,
};
const colour: EffectControl = {
  prop: "glow",
  label: "Glow colour",
  control: "color-token",
  default: "accent",
  options: [
    { value: "accent", label: "Accent" },
    { value: "chart-1", label: "Chart 1" },
  ],
};

/** The effect item.json files, as the registry index lists them. */
function declared(name: string) {
  const file = fileURLToPath(
    new URL(`../../../../packages/ui/src/${name}/item.json`, import.meta.url),
  );
  return JSON.parse(readFileSync(file, "utf8")) as { meta?: Record<string, unknown> };
}

describe("US-MOT-41 Tune any effect in its playground and copy the code", () => {
  describe("control values", () => {
    it("starts every control at its default", () => {
      expect(defaultValues(marquee)).toEqual({
        speed: "normal",
        reverse: false,
        gap: "md",
        edges: "none",
      });
    });

    it("reads only values a control takes from the query string", () => {
      expect(parseValue(slider, "0.3")).toBe(0.3);
      expect(parseValue(slider, "0.32")).toBeUndefined(); // off the steps
      expect(parseValue(slider, "0.5")).toBeUndefined(); // over the maximum
      expect(parseValue(slider, "big")).toBeUndefined();
      expect(parseValue(glowSize, "72")).toBe(72);
      expect(parseValue(glowSize, "72.5")).toBeUndefined();
      expect(parseValue(marquee[0] as EffectControl, "fast")).toBe("fast");
      expect(parseValue(marquee[0] as EffectControl, "warp")).toBeUndefined();
      expect(parseValue(marquee[1] as EffectControl, "true")).toBe(true);
      expect(parseValue(marquee[1] as EffectControl, "yes")).toBeUndefined();
      expect(parseValue(text, "Hello")).toBe("Hello");
      expect(parseValue(text, "  ")).toBeUndefined();
      expect(parseValue(text, "x".repeat(61))).toBeUndefined();
      expect(parseValue(colour, "chart-1")).toBe("chart-1");
      expect(parseValue(colour, "chart-9")).toBeUndefined();
    });

    it("falls back to the default for an invalid query value and names it", () => {
      const { values, invalid } = valuesFromQuery(
        marquee,
        new URLSearchParams("speed=warp&gap=lg&reverse=true"),
      );
      expect(values).toEqual({ speed: "normal", reverse: true, gap: "lg", edges: "none" });
      expect(invalid).toEqual(["speed"]);
    });

    it("writes only the changed controls into the query string, keeping other parameters", () => {
      const values = { ...defaultValues(marquee), speed: "fast", edges: "fade" };
      expect(changedControls(marquee, values).map((control) => control.prop)).toEqual([
        "speed",
        "edges",
      ]);
      expect(queryFor(marquee, values)).toBe("speed=fast&edges=fade");
      expect(queryFor(marquee, defaultValues(marquee))).toBe("");
      // An invalid value read on load is dropped: the control is at its default again.
      expect(queryFor(marquee, defaultValues(marquee), new URLSearchParams("speed=warp&x=1"))).toBe(
        "x=1",
      );
    });

    it("labels a slider's value with its unit", () => {
      expect(sliderLabel(glowSize as Extract<EffectControl, { control: "slider" }>, 72)).toBe(
        "72%",
      );
      expect(sliderLabel(slider as Extract<EffectControl, { control: "slider" }>, 0.2)).toBe(
        "0.20",
      );
    });
  });

  describe("the code", () => {
    const source = effectCodeSource("marquee", [
      { name: "speed", default: '"normal"' },
      { name: "label", default: '"Scrolling list"' },
    ]);

    it("names the component and its import from the item", () => {
      expect(componentName("glow-card")).toBe("GlowCard");
      expect(source.element).toBe("Marquee");
      expect(source.importFrom).toBe("@/components/ui/marquee");
    });

    it('writes "Fast" as <Marquee speed="fast"> and leaves props at their defaults out', () => {
      const code = playgroundCode(source, marquee, { ...defaultValues(marquee), speed: "fast" });
      expect(code).toContain('import { Marquee } from "@/components/ui/marquee"');
      expect(code).toContain('<Marquee label="Customer logos" speed="fast">');
      expect(code).not.toMatch(/reverse|gap=|edges=/);
    });

    it("shows a bare element after Reset", () => {
      const code = playgroundCode(source, marquee, defaultValues(marquee));
      expect(code).toContain('<Marquee label="Customer logos">');
    });

    it("writes numbers, booleans and text as JSX", () => {
      expect(jsxProp("columns", 21)).toBe("columns={21}");
      expect(jsxProp("reverse", true)).toBe("reverse");
      expect(jsxProp("caret", false)).toBe("caret={false}");
      expect(jsxProp("speed", "fast")).toBe('speed="fast"');
      expect(jsxProp("text", 'Say "hi"')).toBe('text={"Say \\"hi\\""}');
    });

    it("always writes a prop with no default of its own, so the copy matches the preview", () => {
      const roll = effectCodeSource("number-roll", [
        { name: "value" },
        { name: "from" },
        { name: "format", default: '"standard"' },
        { name: "locale" },
      ]);
      const controls: EffectControl[] = [
        {
          prop: "value",
          label: "Value",
          control: "slider",
          default: 1284,
          min: 0,
          max: 10000,
          step: 1,
        },
        {
          prop: "from",
          label: "Start from",
          control: "slider",
          default: 0,
          min: 0,
          max: 10000,
          step: 1,
        },
        {
          prop: "format",
          label: "Format",
          control: "select",
          default: "standard",
          options: [
            { value: "standard", label: "Standard" },
            { value: "compact", label: "Compact" },
          ],
        },
      ];
      expect(playgroundCode(roll, controls, defaultValues(controls))).toContain(
        "<NumberRoll value={1284} from={0} />",
      );
    });

    it("writes a Text control on children as the element's content", () => {
      const shimmer = effectCodeSource("text-shimmer", []);
      expect(playgroundCode(shimmer, [text], { children: "Launch day" })).toContain(
        "<TextShimmer>\n  Launch day\n</TextShimmer>",
      );
    });

    it("ends with a comment to share the setup at the page's address", () => {
      expect(shareAddress("https://kolamui.com", "/effects/marquee", "speed=fast")).toBe(
        "kolamui.com/effects/marquee?speed=fast",
      );
      expect(shareAddress("https://kolamui.com", "/effects/marquee", "")).toBe(
        "kolamui.com/effects/marquee",
      );
      expect(shareComment("kolamui.com/effects/marquee")).toBe(
        "// Only changed props are written. Share this setup: kolamui.com/effects/marquee",
      );
    });
  });

  describe("the stage", () => {
    it("starts in the site's mode with the default theme", () => {
      expect(defaultView(true)).toEqual({
        theme: "kolam",
        look: "flat",
        mode: "dark",
        dir: "ltr",
        reduced: false,
      });
    });

    it("puts the theme on the outer scope and the mode on the inner one", () => {
      expect(
        stageScopes({ theme: "peacock", look: "flat", mode: "dark", dir: "rtl", reduced: false }),
      ).toEqual({
        theme: { "data-theme": "peacock" },
        mode: { "data-mode": "dark", dir: "rtl" },
      });
      expect(
        stageScopes({ theme: "kolam", look: "flat", mode: "light", dir: "ltr", reduced: false }),
      ).toEqual({
        theme: {},
        mode: { "data-mode": "light", dir: "ltr" },
      });
    });

    it("lets high contrast replace the picked theme, with no mode", () => {
      const view = {
        theme: "peacock",
        look: "flat",
        mode: "high-contrast",
        dir: "ltr",
        reduced: false,
      } as const;
      expect(stageTheme(view)).toBe("high-contrast");
      expect(stageScopes(view).mode).toEqual({ dir: "ltr" });
    });
  });

  describe("the effect page", () => {
    it("knows every family, in the menu's order", () => {
      const labels = (page: keyof typeof libraryPages) =>
        libraryPages[page].families.map((family) => family.label);
      expect(labels("effects")).toEqual([
        "Text",
        "Cards",
        "Carousels",
        "Scroll",
        "Pointer",
        "Navigation",
        "Showpieces",
      ]);
      expect(labels("backgrounds")).toEqual([
        "Dots & grids",
        "Light & colour",
        "Flowing shaders",
        "Kolam originals",
      ]);
      expect(labels("interactions")).toEqual(["Component effects", "Feedback", "Controls"]);
      expect(libraryFamilyLabel({ family: "component-effects" })).toBe("Component effects");
    });

    it('tags an effect with its family, "3D" and its input, and "Free" only once pricing ships', () => {
      expect(effectTags({ family: "cards", tags: ["3d", "pointer"] }, false)).toEqual([
        "Cards",
        "3D",
        "Pointer",
      ]);
      expect(effectTags({ family: "cards", tags: ["pointer"] }, true)).toEqual([
        "Cards",
        "Pointer",
        "Free",
      ]);
    });

    it("relates up to three effects, the same family first", () => {
      const all = galleryEffects.map(({ name, family }) => ({ name, family }));
      const related = relatedEffects({ name: "typewriter", family: "text" }, all);
      expect(related.map((effect) => effect.name)).toEqual([
        "text-shimmer",
        "number-roll",
        "split-reveal",
      ]);
    });

    it("reads the reduced-motion form as a line under the controls", () => {
      expect(reducedMotionLine("The glow stays centred and doesn't follow the pointer.")).toBe(
        "Reduced motion: the glow stays centred and doesn't follow the pointer.",
      );
    });

    it("carries each effect's controls from the registry index onto its page", () => {
      const docs = galleryEffects.map((effect) => ({
        name: effect.name,
        installNote: "",
        prompt: "",
      }));
      const index = galleryEffects.map((effect) => ({
        name: effect.name,
        kind: "component" as const,
        status: "internal" as const,
        meta: {
          ...declared(effect.name).meta,
          controls: [{ prop: "speed", label: "Speed", control: "toggle", default: false }],
        },
      }));
      const pages = componentPagesFor(
        docs as unknown as Parameters<typeof componentPagesFor>[0],
        index,
        new Date(),
      );
      for (const page of pages) {
        expect(page.controls, page.name).toEqual([
          { prop: "speed", label: "Speed", control: "toggle", default: false },
        ]);
      }
      // A component has no controls.
      const button = componentPagesFor(
        [{ name: "button", installNote: "", prompt: "" }] as unknown as Parameters<
          typeof componentPagesFor
        >[0],
        [{ name: "button", kind: "component", status: "internal", meta: {} }],
        new Date(),
      );
      expect(button[0]?.controls).toBeUndefined();
    });
  });
});
