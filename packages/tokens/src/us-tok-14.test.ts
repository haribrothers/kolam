import { describe, expect, it } from "vitest";
import {
  builtInLook,
  builtInLookIds,
  findLookBlock,
  findScopedLookBlock,
  generateLookBlock,
  generateLooksCss,
  type Look,
  lookProblems,
  tokens,
  validateTokens,
} from "./index";

const look = (id: string): Look => {
  const found = builtInLook(tokens, id);
  if (!found) throw new Error(`no look ${id}`);
  return found;
};

/** The declarations of the first rule whose selector list is exactly `selectors`. */
function declarations(css: string, selectors: string[]): Record<string, string> {
  const head = `${selectors.join(",\n")} {\n`;
  const at = css.indexOf(head);
  if (at === -1) throw new Error(`no rule for ${selectors.join(", ")}`);
  const body = css.slice(at + head.length, css.indexOf("\n}", at + head.length));
  return Object.fromEntries(
    body
      .split("\n")
      .map((line) => /^\s*(--[\w-]+|[\w-]+): (.*);$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => [match[1], match[2]]),
  );
}

describe("US-TOK-14 the built-in looks", () => {
  it("has flat, glass, brutal, material and enterprise with their names and suggestions", () => {
    expect(tokens.looks.items.map((l) => l.id)).toEqual([...builtInLookIds]);
    expect(tokens.looks.items.map((l) => l.name)).toEqual([
      "Flat",
      "Glass",
      "Brutal",
      "Material-style",
      "Enterprise-sharp",
    ]);
    expect(look("glass").suggests).toEqual({ motionScheme: "expressive", effects: ["specular"] });
    expect(look("brutal").suggests).toEqual({ motionScheme: "snappy" });
    expect(look("material").suggests).toEqual({ motionScheme: "expressive", effects: ["ripple"] });
    expect(look("enterprise").suggests).toEqual({ radius: "none", motionScheme: "productive" });
  });

  it("sets only look and component tokens, and lists a solid set where it changes colour", () => {
    expect(validateTokens(tokens)).toEqual([]);
    for (const item of tokens.looks.items) expect(lookProblems(tokens, item), item.id).toEqual([]);
    const broken: Look = {
      ...look("glass"),
      tokens: { "--made-up": "1px" },
      solid: ["--card-radius"],
    };
    expect(lookProblems(tokens, broken)).toEqual([
      "glass sets --made-up, which is not a look or component token.",
      "glass lists --card-radius as solid but doesn't set it.",
      "glass lists the shape token --card-radius as solid; shapes never reset.",
      "glass's scroll needs from, to, range and fallback, and the look must set --chrome-alpha.",
    ]);
  });

  it("writes no block for Flat", () => {
    expect(generateLookBlock(look("flat"))).toBe("");
  });

  it.each(["glass", "brutal", "material", "enterprise"])(
    "writes %s between its markers, on :root and again on every [data-mode] element",
    (id) => {
      const css = generateLookBlock(look(id));
      expect(css.startsWith(`/* kolam:look ${id} */\n`)).toBe(true);
      expect(css.trimEnd().endsWith("/* kolam:look end */")).toBe(true);
      expect(findLookBlock(`@import "tailwindcss";\n${css}`)).toMatchObject({ look: id });
      const values = declarations(css, [":root", "[data-mode]"]);
      for (const [name, value] of Object.entries(look(id).tokens)) {
        if (name in values) expect(values[name], name).toBe(value);
      }
      expect(Object.keys(values).sort()).toEqual(Object.keys(look(id).tokens).sort());
    },
  );

  it("points colours at theme tokens, so a theme change re-tints the look", () => {
    const glass = declarations(generateLookBlock(look("glass")), [":root", "[data-mode]"]);
    expect(glass["--overlay-bg"]).toBe("color-mix(in oklab, var(--popover) 66%, transparent)");
    expect(glass["--card-bg"]).toBe("color-mix(in oklab, var(--surface) 70%, transparent)");
    expect(glass["--look-backdrop"]).toContain("var(--chart-1)");
    expect(generateLookBlock(look("glass"))).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it("writes Brutal's dark-only values: hard shadows use accent in dark mode", () => {
    const css = generateLookBlock(look("brutal"));
    expect(declarations(css, [":root", "[data-mode]"])["--hard-shadow-color"]).toBe(
      "var(--foreground)",
    );
    expect(declarations(css, ['[data-mode="dark"]'])).toEqual({
      "--hard-shadow-color": "var(--accent)",
    });
    expect(css).toContain(
      '@media (prefers-color-scheme: dark) {\n  :root:not([data-mode="light"]) {\n    --hard-shadow-color: var(--accent);\n  }\n}',
    );
  });

  it("paints the page ground with the look backdrop", () => {
    expect(generateLookBlock(look("glass"))).toContain(
      "body {\n  background: var(--look-backdrop, var(--background));\n  background-attachment: fixed;\n}",
    );
    expect(declarations(generateLookBlock(look("brutal")), [":root", "[data-mode]"])).toMatchObject(
      {
        "--look-backdrop": "var(--accent-subtle)",
      },
    );
    expect(generateLookBlock(look("enterprise"))).not.toContain("body {");
  });

  it("never changes the radius scale: corners point at radius tokens", () => {
    for (const id of ["glass", "brutal", "material", "enterprise"]) {
      const css = generateLookBlock(look(id));
      expect(css, id).not.toMatch(/--radius-[\w-]+:/);
      for (const [name, value] of Object.entries(look(id).tokens)) {
        if (name.endsWith("-radius")) expect(value, `${id} ${name}`).toMatch(/var\(--radius-/);
      }
    }
    // Material-style's 28 px dialog follows the radius setting: square with radius none.
    expect(look("material").tokens["--dialog-radius"]).toBe("min(28px, var(--radius-pill))");
    expect(tokens.radius.settings.none?.["radius-pill"]).toBe("0px");
  });

  it("writes a [data-look] block with --scoped that touches nothing outside it", () => {
    const css = generateLookBlock(look("brutal"), { scoped: true });
    expect(css.startsWith("/* kolam:look-scoped brutal */\n")).toBe(true);
    expect(css.trimEnd().endsWith("/* kolam:look-scoped end */")).toBe(true);
    expect(findScopedLookBlock(css, "brutal")).not.toBeNull();
    expect(declarations(css, ['[data-look="brutal"]', '[data-look="brutal"] [data-mode]'])).toEqual(
      look("brutal").tokens,
    );
    expect(
      declarations(css, [
        '[data-look="brutal"][data-mode="dark"]',
        '[data-look="brutal"] [data-mode="dark"]',
        ':where([data-mode="dark"]) [data-look="brutal"]:not([data-mode="light"])',
      ]),
    ).toEqual({ "--hard-shadow-color": "var(--accent)" });
    // Every selector is inside a [data-look="brutal"] element, or is that element.
    for (const line of css.split("\n")) {
      if (/[{,]$/.test(line) && !line.startsWith("@"))
        expect(line).toContain('[data-look="brutal"]');
    }
    expect(css).not.toContain("body");
  });

  it("writes every look scoped in looks.css, for previews", () => {
    const css = generateLooksCss(tokens);
    for (const id of ["glass", "brutal", "material", "enterprise"]) {
      expect(css).toContain(`/* kolam:look-scoped ${id} */`);
    }
    expect(css).not.toContain(":root,\n[data-mode] {");
  });
});
