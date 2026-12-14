import { describe, expect, it } from "vitest";
import {
  builtInLook,
  chromeScroll,
  generateLookBlock,
  generateLooksCss,
  type Look,
  lookProblems,
  tokens,
  withSeeThroughContrast,
} from "./index";

const look = (id: string): Look => {
  const found = builtInLook(tokens, id);
  if (!found) throw new Error(`no ${id} look`);
  return found;
};

/** The declarations of the first rule with exactly these selectors, at this indent. */
function ruleBody(css: string, selectors: string[], indent = ""): string[] {
  const head = selectors
    .map((s, i) => `${indent}${s}${i < selectors.length - 1 ? "," : " {"}`)
    .join("\n");
  const at = css.indexOf(`${head}\n`);
  if (at === -1) return [];
  const body = css.slice(at + head.length + 1);
  return body
    .slice(0, body.indexOf(`\n${indent}}`))
    .split("\n")
    .map((line) => line.trim());
}

const set = ':is([data-theme="high-contrast"], [data-transparency="reduce"])';

describe("US-TOK-20 glass chrome turns more solid as content scrolls under it", () => {
  it("reads the scroll data: 55% at the top, 90% after 160 px, 85% without scroll timelines", () => {
    expect(chromeScroll(look("glass"))).toEqual({
      from: "55%",
      to: "90%",
      range: "0 160px",
      fallback: "85%",
    });
    expect(look("glass").tokens["--chrome-alpha"]).toBe("55%");
    // Dark mode starts higher, so text passes 4.5:1 there too.
    expect(withSeeThroughContrast(look("glass")).darkTokens?.["--chrome-alpha"]).toBe("58%");
  });

  it("registers --chrome-alpha as an inherited percentage that starts solid", () => {
    expect(generateLookBlock(look("glass"))).toContain(
      '@property --chrome-alpha {\n  syntax: "<percentage>";\n  inherits: true;\n  initial-value: 100%;\n}',
    );
  });

  it("draws chrome as the page background at --chrome-alpha, blurred, with the look's hairline", () => {
    const css = generateLookBlock(look("glass"));
    expect(ruleBody(css, ["[data-chrome]"])).toEqual([
      "background-color: color-mix(in oklab, var(--background) var(--chrome-alpha, 100%), transparent);",
      "-webkit-backdrop-filter: var(--chrome-filter, none);",
      "backdrop-filter: var(--chrome-filter, none);",
      "border-color: var(--chrome-border-color, var(--border));",
    ]);
  });

  it("animates --chrome-alpha with the page's scroll, or the nearest scroll area's", () => {
    const css = generateLookBlock(look("glass"));
    expect(css).toContain(
      "@keyframes kolam-chrome-solid {\n  to {\n    --chrome-alpha: 90%;\n  }\n}",
    );
    const supported = css.slice(css.indexOf("@supports (animation-timeline: scroll()) {"));
    expect(ruleBody(supported, ["[data-chrome]"], "  ")).toEqual([
      "animation: kolam-chrome-solid linear both;",
      "animation-timeline: scroll(root);",
      "animation-range: 0 160px;",
    ]);
    expect(ruleBody(supported, ['[data-chrome="nearest"]'], "  ")).toEqual([
      "animation-timeline: scroll(nearest);",
    ]);
    // No script: the block is all the scroll handling there is.
    expect(css).not.toMatch(/addEventListener|onscroll/);
  });

  it("keeps a browser without scroll-driven animations at the fallback, with no animation", () => {
    const css = generateLookBlock(look("glass"));
    const without = css.slice(css.indexOf("@supports not (animation-timeline: scroll()) {"));
    expect(ruleBody(without, ["[data-chrome]"], "  ")).toEqual(["--chrome-alpha: 85%;"]);
    // The animation itself only exists where scroll timelines do, so it can't pin 90%.
    expect(css.indexOf("animation: kolam-chrome-solid")).toBeGreaterThan(
      css.indexOf("@supports (animation-timeline: scroll())"),
    );
  });

  it("follows the look's scroll data, not fixed numbers", () => {
    const glass = look("glass");
    const changed: Look = {
      ...glass,
      tokens: { ...glass.tokens, "--chrome-alpha": "60%" },
      scroll: { from: "60%", to: "95%", range: "0 240px", fallback: "88%" },
    };
    const css = generateLookBlock(changed);
    expect(css).toContain("--chrome-alpha: 95%;");
    expect(css).toContain("animation-range: 0 240px;");
    expect(css).toContain("--chrome-alpha: 88%;");
  });

  it("stops the animation and turns chrome solid in high contrast and with reduced transparency", () => {
    const css = generateLookBlock(look("glass"));
    expect(ruleBody(css, [`${set} [data-chrome]`])).toEqual([
      "animation: none;",
      "--chrome-alpha: initial;",
    ]);
    for (const at of [
      "@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {",
      "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {",
    ]) {
      const inside = css.slice(css.indexOf(at));
      expect(ruleBody(inside, ["[data-chrome]"], "  "), at).toEqual([
        "animation: none;",
        "--chrome-alpha: initial;",
      ]);
    }
    // The reset comes after the animation, so it wins at the same specificity.
    expect(css.lastIndexOf("animation: none;")).toBeGreaterThan(
      css.indexOf("animation: kolam-chrome-solid"),
    );
    const solid = generateLookBlock(look("glass"), { solid: true });
    const always = solid.slice(solid.indexOf("every surface is solid"));
    expect(ruleBody(always, ["[data-chrome]"])).toEqual([
      "animation: none;",
      "--chrome-alpha: initial;",
    ]);
  });

  it("scopes it all to a [data-look] element, and registers the property once in looks.css", () => {
    const css = generateLookBlock(look("glass"), { scoped: true });
    expect(css).toContain('[data-look="glass"] [data-chrome],\n[data-look="glass"][data-chrome] {');
    expect(css).toContain(
      `${set} [data-look="glass"] [data-chrome],\n${set} [data-look="glass"][data-chrome],`,
    );
    expect(generateLooksCss(tokens).match(/@property --chrome-alpha/g)).toHaveLength(1);
  });

  it("leaves chrome alone in every other look, so Flat stays as it is", () => {
    expect(generateLookBlock(look("flat"))).toBe("");
    for (const id of ["brutal", "material", "enterprise"]) {
      const css = generateLookBlock(look(id));
      expect(css, id).not.toContain("data-chrome");
      expect(css, id).not.toContain("@property");
    }
  });

  it("flags scroll data that starts elsewhere or gets clearer as the page scrolls", () => {
    const glass = look("glass");
    expect(
      lookProblems(tokens, { ...glass, scroll: { ...glass.scroll, from: "40%", to: "30%" } }),
    ).toEqual([
      "glass's scroll starts at 40%, not at its --chrome-alpha.",
      "glass's scroll to (30%) is clearer than its start.",
    ]);
  });
});
