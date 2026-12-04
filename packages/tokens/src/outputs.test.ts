import { describe, expect, it } from "vitest";
import {
  generateCss,
  generateDesignTokens,
  generateFigmaVariables,
  generateProjectCss,
  generateTailwindTheme,
  tokens,
} from "./index";

describe("generateCss", () => {
  const css = generateCss(tokens);

  it("writes one primitive per ramp step on :root", () => {
    expect(css).toContain("--k-vermilion-500: #E0502A;");
    const count = Object.values(tokens.color.primitives.families).reduce(
      (n, steps) => n + Object.keys(steps).length,
      0,
    );
    expect(css.match(/--k-[\w-]+: #/g)).toHaveLength(count);
  });

  it("points semantic colours at primitives instead of raw hex", () => {
    expect(css).toContain("--accent: var(--k-vermilion-500);");
    for (const token of tokens.color.tokens.filter((t) => t.ref)) {
      expect(css).not.toContain(`--${token.name}: ${token.value.light};`);
    }
  });

  it("defines the motion, density, layout, chart and focus variables", () => {
    for (const name of [
      "--duration-fast",
      "--ease-standard",
      "--spring-snappy",
      "--control-h: 38px",
      "--card-padding: 16px",
      "--table-row: 40px",
      "--layout-style: flat",
      "--chart-fill-style",
      "--ring-width: 2px",
      "--radius-control: var(--radius-md)",
    ]) {
      expect(css).toContain(name);
    }
  });
});

describe("generateTailwindTheme", () => {
  const theme = generateTailwindTheme(tokens);

  it("maps colours, radii, shadows and sizes into Tailwind's namespaces", () => {
    expect(theme).toContain("@theme inline {");
    expect(theme).toContain("--color-surface: var(--surface);");
    expect(theme).toContain("--radius-card: var(--radius-card);");
    expect(theme).toContain("--shadow-overlay: var(--shadow-overlay);");
    expect(theme).toContain("--shadow-focus-ring: var(--focus-ring);");
    expect(theme).toContain("--spacing-control: var(--control-h);");
    expect(theme).toContain("--container-prose: var(--size-prose);");
    for (const token of tokens.color.tokens) {
      expect(theme).toContain(`--color-${token.name}: var(--${token.name});`);
    }
  });

  it("makes dark: follow data-mode on the element or an ancestor", () => {
    expect(theme).toContain(
      "@custom-variant dark (&:where([data-mode=dark], [data-mode=dark] *));",
    );
  });
});

describe("generateProjectCss", () => {
  it("writes compact density on :root", () => {
    const css = generateProjectCss(tokens, { density: "compact" });
    expect(css).toContain("--control-h: 32px;");
    expect(css).toContain("--card-padding: 12px;");
    expect(css).toContain("--table-row: 32px;");
  });

  it("writes the radius row for the setting and leaves radius-full alone", () => {
    const css = generateProjectCss(tokens, { radius: "lg" });
    expect(css).toContain("--radius-md: 12px;");
    expect(css).toContain("--radius-xl: 16px;");
    expect(css).not.toContain("--radius-full");
  });

  it("writes no radius when the project has none, so the theme's radius applies", () => {
    expect(generateProjectCss(tokens, {})).not.toContain("--radius-");
  });

  it("sets up the inset style with its ground and variant", () => {
    const css = generateProjectCss(tokens, { style: "inset" });
    expect(css).toContain("--layout-style: inset;");
    expect(css).toContain("background: var(--inset-ground);");
    expect(css).toContain("@custom-variant inset (&:where(:not([data-layout-style=flat] *)));");
  });

  it("limits inset: to marked shells in a flat project", () => {
    const css = generateProjectCss(tokens, {});
    expect(css).toContain("--layout-style: flat;");
    expect(css).toContain("@custom-variant inset (&:where([data-layout-style=inset] *));");
    expect(css).not.toContain("inset-ground");
  });
});

describe("generateDesignTokens", () => {
  const w3c = generateDesignTokens(tokens) as Record<
    string,
    Record<string, Record<string, unknown>>
  >;

  it("references primitives from semantic colours, with dark and contrast in extensions", () => {
    expect(w3c.primitive?.vermilion?.["500"]).toEqual({ $type: "color", $value: "#E0502A" });
    const accent = w3c.color?.accent as Record<string, unknown>;
    expect(accent.$value).toBe("{primitive.vermilion.500}");
    expect(accent.$extensions).toMatchObject({
      "com.kolamui": {
        modes: { dark: "{primitive.vermilion.400}", contrast: "{primitive.vermilion.700}" },
      },
    });
  });

  it("replaces dots in names and parses shadows into layers", () => {
    expect(w3c.spacing?.["space-1_5"]).toMatchObject({ $type: "dimension" });
    const overlay = w3c.shadow?.["shadow-overlay"] as { $value: unknown[] };
    expect(overlay.$value[0]).toMatchObject({ offsetY: "8px", blur: "24px", inset: false });
  });

  it("points aliases at their canonical token", () => {
    expect(w3c.alias?.["radius-card"]).toMatchObject({ $value: "{radius.radius-xl}" });
  });
});

describe("generateFigmaVariables", () => {
  const payload = generateFigmaVariables(tokens);

  it("creates Primitives, Color and Dimensions collections with their modes", () => {
    expect(payload.variableCollections.map((c) => c.name)).toEqual([
      "Primitives",
      "Color",
      "Dimensions",
    ]);
    const colorModes = payload.variableModes
      .filter((m) => m.variableCollectionId === "collection_Color")
      .map((m) => m.name);
    expect(colorModes).toEqual(["Light", "Dark", "High contrast"]);
  });

  it("aliases semantic colours to primitives in every mode", () => {
    const values = payload.variableModeValues.filter((v) => v.variableId === "var_color_accent");
    expect(values).toEqual([
      {
        variableId: "var_color_accent",
        modeId: "mode_Color_Light",
        value: { type: "VARIABLE_ALIAS", id: "var_primitive_vermilion_500" },
      },
      {
        variableId: "var_color_accent",
        modeId: "mode_Color_Dark",
        value: { type: "VARIABLE_ALIAS", id: "var_primitive_vermilion_400" },
      },
      {
        variableId: "var_color_accent",
        modeId: "mode_Color_High_contrast",
        value: { type: "VARIABLE_ALIAS", id: "var_primitive_vermilion_700" },
      },
    ]);
  });

  it("gives every variable a value in each of its collection's modes", () => {
    const modesOf = new Map<string, number>();
    for (const m of payload.variableModes) {
      modesOf.set(m.variableCollectionId, (modesOf.get(m.variableCollectionId) ?? 0) + 1);
    }
    for (const variable of payload.variables) {
      const count = payload.variableModeValues.filter((v) => v.variableId === variable.id).length;
      expect(count, variable.name).toBe(modesOf.get(variable.variableCollectionId));
    }
  });
});
