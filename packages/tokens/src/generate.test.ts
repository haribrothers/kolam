import { describe, expect, it } from "vitest";
import { lowerHex } from "./generate";
import { generateCss, tokens } from "./index";

const css = generateCss(tokens);

/** The declarations of the first (or last) rule with exactly this selector. */
function ruleBody(selector: string, source = css, which: "first" | "last" = "first"): string {
  const head = `${selector} {`;
  const start = which === "first" ? source.indexOf(head) : source.lastIndexOf(head);
  if (start === -1) throw new Error(`No rule for ${selector}`);
  const open = start + head.length;
  return source.slice(open, source.indexOf("}", open));
}

/** `--name: value;` pairs of a rule body, as a map. */
function declarations(body: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const match of body.matchAll(/(--[\w\\.-]+):\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name !== undefined && value !== undefined) out.set(name, value.trim());
  }
  return out;
}

describe("generateCss", () => {
  it("matches the CSS snapshot", async () => {
    await expect(css).toMatchFileSnapshot("./__snapshots__/tokens.snap.css");
  });

  it("switches every colour role in the dark blocks", () => {
    const light = declarations(ruleBody(':where(:root, [data-mode="light"])'));
    const dark = declarations(ruleBody(':where([data-mode="dark"])'));
    const osDark = declarations(ruleBody(':where(:root:not([data-mode="light"]))'));

    expect(light.get("--background")).toBe("var(--k-stone-0)");
    expect(dark.get("--background")).toBe("var(--k-stone-940)");
    expect(dark.get("--accent")).toBe("var(--k-vermilion-400)");
    expect(dark.get("--ring-soft")).toBe("rgba(242, 107, 71, 0.3)");
    for (const token of tokens.color.tokens) {
      const expected = token.ref
        ? `var(--k-${token.ref.dark.replace(".", "-")})`
        : lowerHex(token.value.dark);
      expect(dark.get(`--${token.name}`), token.name).toBe(expected);
    }
    expect(osDark).toEqual(dark);
    expect(css).toContain("@media (prefers-color-scheme: dark) {");
  });

  it("keeps high contrast light only", () => {
    const highContrast = declarations(ruleBody('[data-theme="high-contrast"]'));
    const dark = declarations(ruleBody(':where([data-mode="dark"])'));

    // Every colour role is set on the theme block, so no mode block can leak into it.
    for (const token of tokens.color.tokens) {
      expect(highContrast.has(`--${token.name}`), token.name).toBe(true);
    }
    expect(highContrast.get("--background")).toBe("var(--k-stone-0)");
    expect(highContrast.get("--foreground")).toBe("var(--k-stone-1000)");
    expect(highContrast.get("--ring-width")).toBe("3px");
    expect(highContrast.get("--background")).not.toBe(dark.get("--background"));
    expect(ruleBody('[data-theme="high-contrast"]')).not.toContain("data-mode");

    // The OS contrast preference applies the overrides in light mode only.
    expect(css).toContain(
      '@media (prefers-contrast: more) and (prefers-color-scheme: light) {\n  :where(:root:not([data-mode="dark"])) {',
    );
    expect(css).toContain('@media (prefers-contrast: more) {\n  :where([data-mode="light"]) {');
    const osContrast = declarations(ruleBody(':where(:root:not([data-mode="dark"]))'));
    expect(osContrast.get("--foreground")).toBe("var(--k-stone-1000)");
    expect(osContrast.has("--background")).toBe(false);
  });

  it("writes a selector for every density, with the default density on :root", () => {
    for (const [id, values] of Object.entries(tokens.density.modes)) {
      const body = declarations(ruleBody(`[data-density="${id}"]`));
      expect(Object.fromEntries(body)).toEqual(
        Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])),
      );
    }
    expect(css).toContain(
      '[data-density="compact"] {\n  --control-h: 32px;\n  --card-padding: 12px;\n  --table-row: 32px;\n}',
    );
    const root = declarations(ruleBody(":root", css, "last"));
    expect(root.get("--control-h")).toBe("38px");
    expect(root.get("--touch-min")).toBe("44px");
  });

  it("rewrites the radius scale for a radius setting but never radius-full", () => {
    const small = declarations(ruleBody('[data-radius="sm"]'));
    expect(small.get("--radius-md")).toBe("4px");
    expect(small.get("--radius-xs")).toBe("2px");
    expect(small.has("--radius-full")).toBe(false);
    expect(declarations(ruleBody('[data-radius="full"]')).get("--radius-sm")).toBe("9999px");
    // md is the default scale, already on :root.
    expect(css).not.toContain('[data-radius="md"]');
  });

  it("writes every colour token and primitive as a variable", () => {
    for (const token of tokens.color.tokens) {
      expect(css).toContain(`--${token.name}: `);
    }
    for (const [family, steps] of Object.entries(tokens.color.primitives.families)) {
      for (const [step, hex] of Object.entries(steps)) {
        expect(css).toContain(`--k-${family}-${step}: ${hex.toLowerCase()};`);
      }
    }
  });

  it("follows the token source", () => {
    const changed = structuredClone(tokens);
    const accent = changed.color.tokens.find((t) => t.name === "accent");
    if (!accent?.ref) throw new Error("accent has no ref");
    accent.ref.light = "vermilion.600";
    const light = declarations(
      ruleBody(':where(:root, [data-mode="light"])', generateCss(changed)),
    );
    expect(light.get("--accent")).toBe("var(--k-vermilion-600)");
  });

  it("cites no decision, story or question ids", () => {
    expect(css).not.toMatch(/\bD-\d+/);
    expect(css).not.toMatch(/\b(?:US|NFR|Q)-[A-Z0-9]/);
    expect(JSON.stringify(tokens)).not.toMatch(/\b(?:D|Q)-\d+|\b(?:US|NFR)-[A-Z]|\.md\b/);
  });
});
