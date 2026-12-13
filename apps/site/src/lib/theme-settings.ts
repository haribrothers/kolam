import {
  builtInTheme,
  curatedFonts,
  generateThemeFromSeed,
  neutralFamilyNames,
  type Tokens,
} from "@kolamui/tokens";

/** One of the six things a theme is made from, with its default and the values it takes. */
export interface ThemeSetting {
  key: "accent" | "neutral" | "primary" | "radius" | "fonts" | "look";
  title: string;
  text: string;
  /** The `kolam theme set` command that changes it. */
  command: string;
  /** The kolam theme's value. */
  current: string;
  options: { label: string; swatches?: string[]; radius?: string; look?: string }[];
}

/** The six theme settings, from the token package: the kolam theme's values and the options. */
export function themeSettings(tokens: Tokens): ThemeSetting[] {
  const seed = builtInTheme(tokens, "kolam").seed;
  const families = tokens.color.primitives.families as Record<string, Record<string, string>>;
  const stone = families.stone ?? {};
  const vermilion = families.vermilion ?? {};
  const neutralSteps = ["100", "400", "700", "900"];
  const font = typeof seed.font === "string" ? { sans: seed.font, mono: seed.font } : seed.font;
  // The curated fonts, text faces first and code faces last.
  const text = curatedFonts.filter((item) => item.category !== "mono").map((item) => item.family);
  const code = curatedFonts.filter((item) => item.category === "mono").map((item) => item.family);
  const radiusRows = tokens.radius.settings as Record<string, unknown>;
  return [
    {
      key: "accent",
      title: "Accent",
      text: "Your brand colour. Kolam builds an 11-step ramp from it and moves every accent use onto it.",
      command: "kolam theme set accent=#2F6FB0",
      current: seed.accent,
      options: tokens.themes.builtIn
        .filter((theme) => theme.tier === "free" && theme.id !== "high-contrast")
        .map((theme) => ({ label: theme.name, swatches: [theme.seed.accent] })),
    },
    {
      key: "neutral",
      title: "Neutral",
      text: "The greys of grounds, borders and text: Kolam's warm stone, cool zinc or slate, or greys tinted with your accent.",
      command: "kolam theme set neutral=slate",
      current: seed.neutral,
      options: neutralFamilyNames.map((name) => {
        const family =
          name === "stone"
            ? stone
            : (generateThemeFromSeed(tokens, { ...seed, neutral: name }).families.neutral ?? stone);
        return { label: name, swatches: neutralSteps.map((step) => family[step] ?? "") };
      }),
    },
    {
      key: "primary",
      title: "Primary",
      text: "The colour of main buttons: near-black from the neutral greys, or a deep shade of your accent.",
      command: "kolam theme set primary=accent",
      current: seed.primary,
      options: [
        { label: "neutral", swatches: [stone["900"] ?? ""] },
        { label: "accent", swatches: [vermilion["900"] ?? ""] },
      ],
    },
    {
      key: "radius",
      title: "Radius",
      text: "How round corners are. One setting scales every corner, except avatars, switches and dots, which stay round.",
      command: "kolam theme set radius=lg",
      current: seed.radius,
      options: Object.keys(radiusRows)
        .filter((name) => name !== "rule")
        .map((name) => {
          const row = radiusRows[name] as Record<string, string> | undefined;
          return { label: name, radius: row?.["radius-md"] ?? "0px" };
        }),
    },
    {
      key: "fonts",
      title: "Fonts",
      text: "A font for headings, one for text and one for code. Kolam installs each font package and loads it from your project.",
      command: "kolam theme set font=fraunces/inter/jetbrains-mono",
      current: `${font.heading ?? font.sans} · ${font.sans} · ${font.mono}`,
      options: [...text, ...code].map((label) => ({ label })),
    },
    {
      key: "look",
      title: "Look",
      text: "How surfaces are drawn: borders, depth, blur and press feedback. A look never changes your colours or your radius, and some suggest a motion scheme or an effect.",
      command: "kolam theme set look=glass",
      current: "flat",
      options: tokens.looks.items.map((look) => ({ label: look.name, look: look.id })),
    },
  ];
}
