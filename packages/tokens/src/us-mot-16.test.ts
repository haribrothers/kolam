import { describe, expect, it } from "vitest";
import { generateCss, generateThemeBlock, tokens, validateTokens } from "./index";

const defaults = {
  "dialog-enter-scale": "0.98",
  "dialog-enter-y": "0px",
  "overlay-enter-scale": "0.94",
  "overlay-enter-y": "4px",
  "sheet-enter-distance": "100%",
  "toast-enter-y": "8px",
  "press-scale": "1",
  "indicator-duration": "var(--duration-base)",
  "indicator-ease": "var(--ease-standard)",
  "expand-duration": "var(--duration-base)",
  "check-draw-duration": "var(--duration-fast)",
  "switch-thumb-stretch": "1",
  "otp-enter-scale": "1",
};

describe("US-MOT-16 motion moment tokens", () => {
  it("has the 13 moments with their defaults and a usage note each", () => {
    const moments = tokens.motion.moments.tokens;
    expect(Object.fromEntries(moments.map((t) => [t.name, t.value]))).toEqual(defaults);
    for (const moment of moments) expect(moment.usage, moment.name).toBeTruthy();
    expect(validateTokens(tokens)).toEqual([]);
  });

  it("flags a moment without a usage note", () => {
    const broken = structuredClone(tokens);
    (broken.motion.moments.tokens[0] as { usage: string }).usage = "";
    expect(validateTokens(broken)).toContain(
      'Token "dialog-enter-scale" (motion.moments) has no usage note.',
    );
  });

  it("writes every moment with its default in kolam.css and in a project's theme block", () => {
    for (const css of [generateCss(tokens), generateThemeBlock(tokens, { theme: "turmeric" })]) {
      for (const [name, value] of Object.entries(defaults)) {
        expect(css).toContain(`  --${name}: ${value};`);
      }
    }
  });
});
