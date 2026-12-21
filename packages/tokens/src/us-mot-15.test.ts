import { describe, expect, it } from "vitest";
import {
  builtInThemeFiles,
  generateProjectCss,
  generateThemeBlock,
  generateThemeFromSeed,
  type MotionScheme,
  motionSchemeDeclarations,
  motionSchemes,
  tokens,
  withMotionScheme,
} from "./index";

/** The `--k-` motion primitives a theme block writes, by name. */
function motionPrimitives(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of block.matchAll(/^\s*--k-((?:duration|ease)-[\w-]+): ([^;]+);/gm)) {
    out[match[1] as string] = match[2] as string;
  }
  for (const match of block.matchAll(/^\s*--(spring-[\w-]+): ([\d.]+ [\d.]+);/gm)) {
    out[match[1] as string] = match[2] as string;
  }
  return out;
}

/** The motion values every theme block carried before schemes existed (the standard scheme). */
const today = {
  "duration-instant": "0ms",
  "duration-fast": "120ms",
  "duration-base": "200ms",
  "duration-slow": "320ms",
  "duration-slower": "480ms",
  "duration-tick": "600ms",
  "duration-page": "640ms",
  "duration-trace": "1200ms",
  "duration-loop": "1600ms",
  "duration-ambient": "12000ms",
  "ease-standard": "cubic-bezier(0.2, 0, 0, 1)",
  "ease-enter": "cubic-bezier(0, 0, 0.2, 1)",
  "ease-exit": "cubic-bezier(0.4, 0, 1, 1)",
  "ease-in-out": "cubic-bezier(0.4, 0, 0.2, 1)",
  "spring-snappy": "500 32",
  "spring-gentle": "260 30",
  "spring-bouncy": "400 18",
};

/** CSS formatters print `.2` as `0.2`, and so does the theme block. */
const printed = (value: string) => value.replace(/(^|[\s(,])\.(\d)/g, "$10.$2");

describe("US-MOT-15 motion schemes in the token output", () => {
  it("lists the five schemes, standard first", () => {
    expect(motionSchemes).toEqual(["standard", "expressive", "calm", "snappy", "productive"]);
    for (const scheme of motionSchemes) expect(tokens.motion.schemes[scheme].usage).toBeTruthy();
  });

  it("keeps the standard scheme equal to the token defaults", () => {
    const standard = tokens.motion.schemes.standard as unknown as Record<string, unknown>;
    for (const token of [...tokens.motion.duration, ...tokens.motion.easing]) {
      if (token.name in standard) expect(standard[token.name], token.name).toBe(token.value);
    }
    for (const token of tokens.motion.spring) {
      expect(standard[token.name], token.name).toEqual(token.value);
    }
    expect(withMotionScheme(tokens, "standard")).toBe(tokens);
  });

  it("writes the same theme block for standard as for no scheme, with today's values", () => {
    for (const theme of Object.keys(builtInThemeFiles)) {
      const none = generateThemeBlock(tokens, { theme });
      expect(generateThemeBlock(tokens, { theme, motion: "standard" }), theme).toBe(none);
      expect(motionPrimitives(none), theme).toEqual(today);
    }
    const custom = generateThemeFromSeed(tokens, builtInThemeFiles.peacock?.seed as never, {
      id: "local:custom",
      name: "Custom",
    });
    expect(generateThemeBlock(tokens, { file: custom, motion: "standard" })).toBe(
      generateThemeBlock(tokens, { file: custom }),
    );
    expect(generateProjectCss(tokens, { motion: "standard" })).toBe(generateProjectCss(tokens, {}));
  });

  it.each(motionSchemes.filter((s) => s !== "standard"))(
    "writes the %s values for the durations, easings and springs a scheme sets",
    (scheme) => {
      const values = tokens.motion.schemes[scheme];
      const block = generateThemeBlock(tokens, { theme: "kolam", motion: scheme });
      const written = motionPrimitives(block);
      expect(written["duration-fast"]).toBe(values["duration-fast"]);
      expect(written["duration-base"]).toBe(values["duration-base"]);
      expect(written["duration-slow"]).toBe(values["duration-slow"]);
      expect(written["duration-slower"]).toBe(values["duration-slower"]);
      expect(written["ease-standard"]).toBe(printed(values["ease-standard"]));
      expect(written["ease-enter"]).toBe(printed(values["ease-enter"]));
      expect(written["ease-exit"]).toBe(printed(values["ease-exit"]));
      for (const spring of ["spring-snappy", "spring-gentle", "spring-bouncy"] as const) {
        expect(written[spring]).toBe(`${values[spring].stiffness} ${values[spring].damping}`);
      }
      expect(block).toContain(
        `/* Project settings from kolam.json: style "flat", motion "${scheme}". */`,
      );
    },
  );

  it.each(motionSchemes)("keeps the fixed motion tokens and the moments in %s", (scheme) => {
    const written = motionPrimitives(generateThemeBlock(tokens, { motion: scheme }));
    for (const name of [
      "duration-instant",
      "duration-tick",
      "duration-page",
      "duration-trace",
      "duration-loop",
      "duration-ambient",
      "ease-in-out",
    ] as const) {
      expect(written[name], name).toBe(today[name]);
    }
    const view = withMotionScheme(tokens, scheme);
    expect(view.motion.stagger).toEqual(tokens.motion.stagger);
    expect(view.motion.depth).toEqual(tokens.motion.depth);
    // Only the moments the scheme names change; every other moment keeps its default.
    const own = tokens.motion.schemes[scheme].moments ?? {};
    for (const [i, moment] of view.motion.moments.tokens.entries()) {
      const before = tokens.motion.moments.tokens[i];
      expect(moment.name).toBe(before?.name);
      expect(moment.value, moment.name).toBe(own[moment.name] ?? before?.value);
    }
    const block = generateThemeBlock(tokens, { motion: scheme });
    expect(block).toContain("--stagger: var(--k-stagger);");
    expect(block).toContain("--perspective-near: var(--k-perspective-near);");
    expect(block).toContain("--dialog-enter-scale: 0.98;");
  });

  it("only changes the motion lines, so reduced motion and every other token stay the same", () => {
    const standard = generateThemeBlock(tokens, {}).split("\n");
    for (const scheme of motionSchemes) {
      const lines = generateThemeBlock(tokens, { motion: scheme }).split("\n");
      expect(lines).toHaveLength(standard.length);
      const changed = lines.filter((line, i) => line !== standard[i]);
      const own = Object.keys(tokens.motion.schemes[scheme].moments ?? {});
      for (const line of changed) {
        const moment = own.some((name) => line.startsWith(`  --${name}: `));
        if (!moment) {
          expect(line).toMatch(/--k-(duration|ease)-|--spring-|Project settings from kolam.json/);
        }
      }
    }
    // The reduced-motion variants are the same rules in every scheme.
    const variants = (block: string) => block.slice(block.indexOf("@custom-variant motion-reduce"));
    expect(variants(generateThemeBlock(tokens, { motion: "expressive" }))).toContain(
      "@media (prefers-reduced-motion: reduce)",
    );
  });

  it("declares a scheme for one element, with the moments that refer to it", () => {
    const declarations = motionSchemeDeclarations(tokens, "snappy");
    expect(declarations["--duration-base"]).toBe("140ms");
    expect(declarations["--ease-enter"]).toBe("cubic-bezier(0, 0, 0, 1)");
    expect(declarations["--spring-bouncy"]).toBe("600 30");
    expect(declarations["--indicator-duration"]).toBe("var(--duration-base)");
    expect(declarations["--check-draw-duration"]).toBe("var(--duration-fast)");
    expect(declarations).not.toHaveProperty("--duration-tick");
    expect(declarations).not.toHaveProperty("--press-scale");
  });

  it("refuses an unknown scheme", () => {
    expect(() => withMotionScheme(tokens, "wild" as MotionScheme)).toThrow(
      /standard, expressive, calm, snappy, productive/,
    );
  });
});
