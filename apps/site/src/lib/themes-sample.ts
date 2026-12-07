import { generateTheme, tokens } from "@kolamui/tokens";
import type { RegistryItem } from "./registry-items.ts";

/**
 * Sample index entries for paid themes, for the gallery's states sheet and tests: what the paid
 * registry's build will publish for each one, which is a picture, four colours and no tokens.
 * The colours here come from the theme seeds, and the picture is a drawing made from them.
 */

const swatchNames = ["background", "foreground", "primary", "accent"] as const;

/** A stand-in for a pre-rendered preview: a card, two lines and a button in the four colours. */
export function samplePicture(colours: readonly string[]): string {
  const [ground = "", text = "", primary = "", accent = ""] = colours;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">',
    `<rect width="640" height="400" fill="${ground}"/>`,
    `<rect x="60" y="60" width="520" height="280" rx="16" fill="${ground}" stroke="${text}" stroke-opacity=".25" stroke-width="2"/>`,
    `<circle cx="120" cy="120" r="28" fill="${accent}"/>`,
    `<rect x="168" y="100" width="220" height="16" rx="8" fill="${text}"/>`,
    `<rect x="168" y="128" width="300" height="12" rx="6" fill="${text}" fill-opacity=".5"/>`,
    `<rect x="92" y="190" width="456" height="48" rx="10" fill="none" stroke="${text}" stroke-opacity=".35" stroke-width="2"/>`,
    `<rect x="428" y="268" width="120" height="44" rx="10" fill="${primary}"/>`,
    "</svg>",
  ].join("");
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function sampleProThemes(): RegistryItem[] {
  return tokens.themes.builtIn
    .filter((theme) => theme.tier === "pro")
    .map((theme) => {
      const file = generateTheme(tokens, theme.id);
      const mode = file.modes === "dark" ? "dark" : "light";
      const swatches = swatchNames.map((name) => file.tokens[name]?.[mode]?.value ?? "");
      return {
        name: theme.id,
        kind: "theme",
        version: "1.0.0",
        title: theme.name,
        summary: theme.description ?? "",
        status: "stable",
        pro: true,
        meta: { modes: file.modes, swatches, thumbnail: samplePicture(swatches) },
      } satisfies RegistryItem;
    });
}
