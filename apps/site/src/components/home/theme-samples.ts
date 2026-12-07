import { generateTheme, type ThemeFile, tokens } from "@kolamui/tokens";
import { type StudioThemeId, studioThemes } from "./content";

// Built when the page is built: the Studio band's sample themes and the values the "One theme
// everywhere" card shows, all expanded from theme seeds by the theme rule.

/**
 * Monsoon is a sample Studio theme rather than a built-in one: a blue accent from the status
 * palette on the slate neutral.
 */
const sampleTokens = {
  ...tokens,
  themes: {
    ...tokens.themes,
    builtIn: [
      ...tokens.themes.builtIn,
      {
        id: "monsoon",
        name: "Monsoon",
        tier: "free",
        modes: "light+dark",
        seed: {
          accent: tokens.color.primitives.families.blue?.["700"] ?? "",
          neutral: "slate",
          primary: "accent",
          radius: "md",
          font: { sans: "Geist", mono: "Geist Mono" },
        },
      },
    ],
  },
} as typeof tokens;

function lightValues(file: ThemeFile): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [name, modes] of Object.entries(file.tokens)) {
    const light = modes.light?.value;
    if (light) values[name] = light;
  }
  return { ...values, ...file.radius };
}

const files = Object.fromEntries(
  studioThemes.map((theme) => [theme.id, generateTheme(sampleTokens, theme.id)]),
) as Record<StudioThemeId, ThemeFile>;

/** Each sample theme's light tokens, scoped to `[data-studio-theme="<id>"]`. */
export function studioThemeCss(): string {
  return studioThemes
    .map((theme) => {
      const declarations = Object.entries(lightValues(files[theme.id]))
        .map(([name, value]) => `--${name}:${value};`)
        .join("");
      return `[data-studio-theme="${theme.id}"]{${declarations}}`;
    })
    .join("\n");
}

/** The Kolam theme's values for `--primary`, `--accent` and `--radius-md`, as written in CSS. */
export function kolamThemeValues(): { name: string; value: string }[] {
  const values = lightValues(files.kolam);
  return ["primary", "accent", "radius-md"].map((name) => ({
    name: `--${name}`,
    value: (values[name] ?? "").toUpperCase().replace("PX", "px"),
  }));
}
