import { describe, expect, it } from "vitest";
import {
  assertValidTokens,
  checkContrast,
  checkStatedRatios,
  colorIn,
  contrastRatio,
  roundDown,
  tokens,
  validateTokens,
} from "./index";
import type { Tokens } from "./types";

const copy = (): Tokens => structuredClone(tokens);
const color = (t: Tokens, name: string) => {
  const token = t.color.tokens.find((c) => c.name === name);
  if (!token) throw new Error(name);
  return token;
};

describe("validateTokens", () => {
  it("accepts the shipped tokens", () => {
    expect(validateTokens(tokens)).toEqual([]);
    expect(() => assertValidTokens(tokens)).not.toThrow();
  });

  it("names the token and mode whose value differs from its ref", () => {
    const t = copy();
    color(t, "accent").value.dark = "#123456";
    expect(validateTokens(t)).toEqual([
      'Token "accent" (dark) has value #123456, but its ref vermilion.400 is #F26B47.',
    ]);
    expect(() => assertValidTokens(t)).toThrow(/accent.*dark/);
  });

  it("refuses a ref to a missing primitive", () => {
    const t = copy();
    const ref = color(t, "surface").ref;
    if (ref) ref.light = "stone.7";
    expect(validateTokens(t)[0]).toMatch(/"surface" \(light\) refers to "stone.7"/);
  });

  it("names a token without a usage note, in any group", () => {
    const t = copy();
    const space = t.spacing.tokens[0];
    const alias = t.aliases.tokens[0];
    if (!space || !alias) throw new Error("fixture");
    space.usage = "";
    alias.usage = " ";
    expect(validateTokens(t)).toEqual([
      `Token "${space.name}" (spacing) has no usage note.`,
      `Token "${alias.name}" (aliases) has no usage note.`,
    ]);
  });

  it("refuses an alias to a token that does not exist", () => {
    const t = copy();
    const alias = t.aliases.tokens[0];
    if (!alias) throw new Error("fixture");
    alias.to = "radius-huge";
    expect(validateTokens(t)).toContain(
      `Alias "${alias.name}" points at "radius-huge", which is not a token.`,
    );
  });
});

describe("contrast", () => {
  it("computes WCAG ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(contrastRatio("rgba(0,0,0,0.5)", "#FFFFFF")).toBeNull();
    expect(roundDown(4.49)).toBe(4.4);
  });

  it("finds every token above its minimum on every ground and mode", () => {
    expect(checkContrast(tokens)).toEqual([]);
  });

  it("fails a token that drops below its minimum, naming the ground and mode", () => {
    const t = copy();
    color(t, "muted-foreground").value.light = "#C8C6C2";
    const problems = checkContrast(t);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]?.token).toBe("muted-foreground");
    expect(problems[0]?.message).toMatch(/on background in light, below 4.5:1/);
  });

  it("matches every ratio stated in a usage note to a computed one", () => {
    expect(checkStatedRatios(tokens)).toEqual([]);
  });

  it("fails a usage note whose stated ratio is wrong", () => {
    const t = copy();
    const token = color(t, "placeholder");
    token.usage = token.usage.replace("4.6:1", "4.9:1");
    expect(checkStatedRatios(t)).toEqual([
      {
        token: "placeholder",
        message: "usage note states 4.9:1, which is not its contrast on any ground it names",
      },
    ]);
  });

  it("keeps text at 7:1 and borders at 3:1 in high contrast", () => {
    for (const token of tokens.color.tokens.filter((c) => c.role === "text" && c.check)) {
      for (const ground of token.check?.grounds ?? []) {
        const ratio = contrastRatio(
          colorIn(token, "contrast"),
          colorIn(color(tokens, ground), "contrast"),
        );
        expect(ratio, `${token.name} on ${ground}`).toBeGreaterThanOrEqual(7);
      }
    }
    for (const name of ["input", "border"]) {
      const ratio = contrastRatio(
        colorIn(color(tokens, name), "contrast"),
        colorIn(color(tokens, "surface"), "contrast"),
      );
      expect(ratio, name).toBeGreaterThanOrEqual(3);
    }
  });
});
