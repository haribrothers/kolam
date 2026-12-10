import { describe, expect, it } from "vitest";
import {
  builtInLook,
  contrastRatio,
  generateLookBlock,
  type Look,
  themeFile,
  tokens,
} from "./index";

const look = (id: string): Look => {
  const found = builtInLook(tokens, id);
  if (!found) throw new Error(`no look ${id}`);
  return found;
};

/** The body of the first rule whose selector list is exactly `selectors`. */
function ruleBody(css: string, selectors: string[], indent = ""): string {
  const head = `${selectors.map((s) => `${indent}${s}`).join(",\n")} {\n`;
  const at = css.indexOf(head);
  if (at === -1) throw new Error(`no rule for ${selectors.join(", ")}`);
  return css.slice(at + head.length, css.indexOf(`\n${indent}}`, at + head.length));
}

const resetOf = (body: string) =>
  body
    .split("\n")
    .map((line) => /^\s*(--[\w-]+): initial;$/.exec(line)?.[1])
    .filter(Boolean);

const set = ':is([data-theme="high-contrast"], [data-transparency="reduce"])';

describe("US-TOK-19 every look stays readable in high contrast and with reduced transparency", () => {
  it.each(["glass", "brutal", "material"])(
    "resets %s's solid list in high contrast and with data-transparency=reduce",
    (id) => {
      const css = generateLookBlock(look(id));
      const body = ruleBody(css, [`:root${set}`, set, `${set} [data-mode]`, `[data-mode]${set}`]);
      expect(resetOf(body)).toEqual(look(id).solid);
    },
  );

  it("resets them with prefers-reduced-transparency and prefers-contrast: more", () => {
    const css = generateLookBlock(look("glass"));
    const at = css.indexOf(
      "@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {",
    );
    expect(at).toBeGreaterThan(-1);
    const body = ruleBody(
      css.slice(at),
      [":root", ':root:not([data-mode="light"])', "[data-mode]"],
      "  ",
    );
    expect(resetOf(body)).toEqual(look("glass").solid);
  });

  it("resets a dark section inside a glass page in high contrast", () => {
    // `[data-theme="high-contrast"] [data-mode]` matches the section; it outranks the
    // `[data-mode="dark"]` values and comes after them.
    const css = generateLookBlock(look("glass"));
    expect(css.indexOf(`${set} [data-mode]`)).toBeGreaterThan(css.indexOf('[data-mode="dark"] {'));
  });

  it("never resets a shape token, so nothing moves when the setting changes", () => {
    for (const id of ["glass", "brutal", "material", "enterprise"]) {
      for (const name of look(id).solid) {
        expect(name, `${id} ${name}`).not.toMatch(/-(width|radius|press-x|press-y|size)$/);
      }
    }
    // Brutal and Material-style keep their borders, corners and hard shadow offsets.
    expect(look("brutal").solid).toEqual(["--look-backdrop"]);
    expect(look("material").solid).toEqual([
      "--look-backdrop",
      "--card-bg",
      "--overlay-bg",
      "--tabs-selected-bg",
    ]);
  });

  it("makes glass solid in browsers without backdrop-filter, keeping the page ground", () => {
    const css = generateLookBlock(look("glass"));
    const at = css.indexOf(
      "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {",
    );
    expect(at).toBeGreaterThan(-1);
    const body = ruleBody(
      css.slice(at),
      [":root", ':root:not([data-mode="light"])', "[data-mode]"],
      "  ",
    );
    expect(resetOf(body)).toEqual(look("glass").solid.filter((n) => n !== "--look-backdrop"));
    expect(generateLookBlock(look("brutal"))).not.toContain("@supports");
  });

  it("resets everywhere when the project's own theme is high contrast", () => {
    const css = generateLookBlock(look("glass"), { solid: true });
    const body = ruleBody(css, [":root", ':root:not([data-mode="light"])', "[data-mode]"]);
    expect(resetOf(body)).toEqual(look("glass").solid);
  });

  it("covers a scoped look under a high-contrast or reduced-transparency page", () => {
    const css = generateLookBlock(look("glass"), { scoped: true });
    const scope = '[data-look="glass"]';
    const body = ruleBody(css, [
      `${set} ${scope}`,
      `${scope}${set}`,
      `${scope} ${set}`,
      `${set} ${scope} [data-mode]`,
      `${scope}${set} [data-mode]`,
      `${scope} ${set} [data-mode]`,
    ]);
    expect(resetOf(body)).toEqual(look("glass").solid);
  });

  it("falls back to high-contrast borders of at least 3:1 on every solid surface", () => {
    const file = themeFile("high-contrast");
    const value = (name: string) => file.tokens[name]?.light?.value ?? "";
    for (const border of ["border", "input"]) {
      for (const ground of ["background", "surface", "popover"]) {
        const ratio = contrastRatio(value(border), value(ground)) ?? 0;
        expect(ratio, `${border} on ${ground}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
