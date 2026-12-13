import { type Tokens, tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { themeSettings } from "./theme-settings";
import {
  groupColourRows,
  shortUsage,
  tokenReference,
  tokenTabLabels,
  tokenTabs,
  tokenTiers,
} from "./token-reference";

/** Every token name in tokens.json that the reference must list. */
function allTokenNames(source: Tokens): string[] {
  return [
    ...source.color.tokens.map((t) => t.name),
    ...source.opacity.tokens.map((t) => t.name),
    ...source.chart.tokens.map((t) => t.name),
    ...Object.keys(source.type.families).map((family) => `font-${family}`),
    ...source.type.groups.flatMap((group) => group.styles.map((style) => style.name)),
    ...source.spacing.tokens.map((t) => t.name),
    ...source.size.tokens.map((t) => t.name),
    ...Object.keys(source.density.modes[source.density.default] ?? {}),
    "touch-min",
    ...source.radius.tokens.map((t) => t.name),
    ...source.shadow.tokens.map((t) => t.name),
    ...source.focus.tokens.map((t) => t.name),
    ...source.look.tokens.map((t) => t.name),
    ...source.layout.tokens.map((t) => t.name),
    ...source.zIndex.tokens.map((t) => t.name),
    ...source.motion.duration.map((t) => t.name),
    ...source.motion.easing.map((t) => t.name),
    ...source.motion.spring.map((t) => t.name),
    ...source.motion.stagger.map((t) => t.name),
    ...source.motion.depth.map((t) => t.name),
    ...source.aliases.tokens.map((t) => t.name),
  ];
}

describe("US-TOK-03 Look up any token on the reference page", () => {
  it("shows the three tiers in order, each with an example token", () => {
    expect(tokenTiers(tokens)).toEqual([
      {
        title: "1 · Primitive",
        text: "Raw values with no meaning.",
        example: "--k-vermilion-500: #E0502A",
      },
      {
        title: "2 · Semantic",
        text: "What a value is for. Themes swap these.",
        example: "--accent: var(--k-vermilion-500)",
      },
      {
        title: "3 · Component",
        text: "One part of one component. Optional.",
        example: "--button-radius: var(--radius-md)",
      },
    ]);
  });

  it("has the tabs Colour · Type · Space & size · Radius · Shadow · Look · Layout · Motion", () => {
    expect(tokenTabs.map((tab) => tokenTabLabels[tab])).toEqual([
      "Colour",
      "Type",
      "Space & size",
      "Radius",
      "Shadow",
      "Look",
      "Layout",
      "Motion",
    ]);
  });

  it("lists every token in exactly one tab", () => {
    const groups = tokenReference(tokens);
    const listed = tokenTabs.flatMap((tab) => groups[tab].map((row) => row.name));
    expect([...listed].sort()).toEqual([...allTokenNames(tokens)].sort());
    // Names can repeat across kinds (the colour `--code` and the type style `.code`); rows can't.
    const rows = tokenTabs.flatMap((tab) => groups[tab].map((row) => row.token));
    expect(new Set(rows).size).toBe(rows.length);
  });

  it("gives each colour row its light and dark values, Tailwind class and use", () => {
    const background = tokenReference(tokens).colour.find((row) => row.name === "background");
    expect(background).toMatchObject({
      token: "--background",
      light: "#FFFFFF",
      dark: "#0F0F11",
      swatch: true,
      tailwind: "bg-background",
      usedFor: "Page background",
    });
    const border = tokenReference(tokens).colour.find((row) => row.name === "input");
    expect(border?.tailwind).toBe("border-input");
  });

  it("ends a checked token's use with its contrast on its first ground", () => {
    const rows = tokenReference(tokens).colour;
    expect(rows.find((row) => row.name === "muted-foreground")?.usedFor).toBe(
      "Secondary text (6.4:1)",
    );
    expect(rows.find((row) => row.name === "foreground")?.usedFor).toBe("Body text (17.7:1)");
  });

  it("lists the layout tokens with their values and notes", () => {
    const layout = tokenReference(tokens).layout;
    const value = (name: string) => layout.find((row) => row.name === name)?.value;
    expect(layout.map((row) => row.token)).toEqual(
      expect.arrayContaining([
        "--layout-style",
        "--inset-ground",
        "--container",
        "--sidebar-width",
        "--sidebar-collapsed",
        "--docs-nav-width",
      ]),
    );
    expect(value("container")).toBe("1240px");
    expect(value("sidebar-width")).toBe("240px");
    expect(value("sidebar-collapsed")).toBe("56px");
    expect(value("docs-nav-width")).toBe("248px");
    expect(layout.every((row) => row.usedFor.length > 0)).toBe(true);
  });

  it("shows a token added to @kolamui/tokens with no edit to the page", () => {
    const added: Tokens = structuredClone(tokens);
    added.color.tokens.push({
      name: "brand-new",
      value: { light: "#123456", dark: "#654321" },
      role: "fill",
      usage: "A new fill. For testing.",
    });
    added.motion.duration.push({ name: "duration-glacial", value: "2000ms", usage: "Slow." });
    const groups = tokenReference(added);
    expect(groups.colour.find((row) => row.name === "brand-new")).toMatchObject({
      light: "#123456",
      dark: "#654321",
      tailwind: "bg-brand-new",
      usedFor: "A new fill",
    });
    expect(groups.motion.map((row) => row.name)).toContain("duration-glacial");
  });

  it("shows the high-contrast value only where it differs", () => {
    const rows = tokenReference(tokens).colour;
    expect(rows.find((row) => row.name === "background-sunken")?.contrast).toBe("#FFFFFF");
    expect(rows.find((row) => row.name === "background")?.contrast).toBeUndefined();
  });

  it("keeps the first phrase of a usage note", () => {
    expect(shortUsage("Secondary text: descriptions, help text.")).toBe("Secondary text");
    expect(shortUsage("Card, table and divider lines. Decorative.")).toBe(
      "Card, table and divider lines",
    );
  });

  it("puts every colour in exactly one group, the rarely changed ones last and collapsed", () => {
    const rows = tokenReference(tokens).colour;
    const groups = groupColourRows(rows);
    expect(groups.flatMap((group) => group.rows)).toHaveLength(rows.length);
    expect(new Set(groups.flatMap((group) => group.rows.map((row) => row.name))).size).toBe(
      rows.length,
    );
    expect(groups.map((group) => group.collapsed)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(groups.find((group) => group.id === "grounds")?.rows.map((row) => row.name)).toContain(
      "background",
    );
  });

  it("describes the six theme settings from the token package", () => {
    const settings = themeSettings(tokens);
    expect(settings.map((setting) => setting.key)).toEqual([
      "accent",
      "neutral",
      "primary",
      "radius",
      "fonts",
      "look",
    ]);
    expect(settings[0]?.current).toBe("#E0502A");
    expect(settings[1]?.options.map((option) => option.label)).toEqual([
      "stone",
      "zinc",
      "slate",
      "tinted",
    ]);
    expect(settings[3]?.options.map((option) => option.label)).toEqual([
      "none",
      "sm",
      "md",
      "lg",
      "full",
    ]);
    for (const setting of settings) expect(setting.command).toMatch(/^kolam theme set /);
    // US-TOK-26: the fonts tile sets all three roles and offers the 40 curated fonts.
    expect(settings[4]?.command).toBe("kolam theme set font=fraunces/inter/jetbrains-mono");
    expect(settings[4]?.current).toBe("Geist · Geist · Geist Mono");
    expect(settings[4]?.options).toHaveLength(40);
  });
});
