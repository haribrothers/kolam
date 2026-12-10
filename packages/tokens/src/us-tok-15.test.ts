import { describe, expect, it } from "vitest";
import {
  builtInLook,
  checkSeeThrough,
  generateLookBlock,
  type Look,
  seeThroughLayers,
  tokens,
  withSeeThroughContrast,
} from "./index";

const glass = (): Look => {
  const found = builtInLook(tokens, "glass");
  if (!found) throw new Error("no glass look");
  return found;
};

describe("US-TOK-15 the see-through contrast check", () => {
  it("measures every glass layer people read text on", () => {
    expect(
      seeThroughLayers(glass().tokens)
        .map((layer) => `${layer.token} ${layer.source} ${layer.percent}`)
        .sort(),
    ).toEqual([
      "--button-outline-bg surface 55",
      "--card-bg surface 70",
      "--chrome-alpha background 55",
      "--field-bg surface 60",
      "--float-bg popover 58",
      "--overlay-bg popover 66",
      "--tabs-selected-bg surface 85",
    ]);
  });

  it("passes as written in light mode, and names each layer that fails in dark", () => {
    const problems = checkSeeThrough(glass());
    expect(problems.filter((p) => p.mode === "light")).toEqual([]);
    expect([...new Set(problems.map((p) => p.token))].sort()).toEqual([
      "--button-outline-bg",
      "--chrome-alpha",
      "--float-bg",
    ]);
    expect(problems[0]?.message).toMatch(/^Text on --[\w-]+ at \d+% over [\w-]+ is [\d.]+:1 in /);
  });

  it("raises each failing layer just enough, so text passes 4.5:1 over every ground", () => {
    const fixed = withSeeThroughContrast(glass());
    expect(checkSeeThrough(fixed)).toEqual([]);
    // Light values stay as the look sets them; only the dark ones that failed go up.
    expect(fixed.tokens).toEqual(glass().tokens);
    expect(fixed.darkTokens).toEqual({
      "--chrome-alpha": "58%",
      "--float-bg": "color-mix(in oklab, var(--popover) 63%, transparent)",
      "--button-outline-bg": "color-mix(in oklab, var(--surface) 60%, transparent)",
    });
    // One percent less would fail again: the layer stays as clear as it can.
    for (const [token, value] of Object.entries(fixed.darkTokens ?? {})) {
      const lower = value.replace(/(\d+)%/, (_, n) => `${Number(n) - 1}%`);
      const worse = { ...fixed, darkTokens: { ...fixed.darkTokens, [token]: lower } };
      expect(
        checkSeeThrough(worse).some((p) => p.token === token),
        token,
      ).toBe(true);
    }
  });

  it("writes the raised values into the look block", () => {
    expect(generateLookBlock(glass())).toContain(
      '[data-mode="dark"] {\n  --chrome-alpha: 58%;\n  --float-bg: color-mix(in oklab, var(--popover) 63%, transparent);\n  --button-outline-bg: color-mix(in oklab, var(--surface) 60%, transparent);\n}',
    );
  });

  it("finds a layer too clear to read", () => {
    const clear = {
      ...glass(),
      tokens: { "--overlay-bg": "color-mix(in oklab, var(--popover) 20%, transparent)" },
    };
    const problems = checkSeeThrough(clear);
    expect(problems.some((p) => p.mode === "light" && p.ground === "foreground")).toBe(true);
    expect(problems.some((p) => p.theme === "peacock")).toBe(true);
  });
});
