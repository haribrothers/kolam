/** An accent colour: its id on `<html data-accent>`, its name and the colours it is made from. */
interface AccentSwatch {
  id: string;
  name: string;
  /** The colour on a light page, the one the swatch shows, and the one on a dark page. */
  light: string;
  dark: string;
  /** What the swatch shows, when its colour for a light page would be lost on a dark one. */
  swatch?: string;
  /** Set when white text reads on the light colour; text on it is ink otherwise. */
  whiteText?: boolean;
}

export const accents = [
  { id: "vermilion", name: "Vermilion", light: "--k-vermilion-500", dark: "--k-vermilion-400" },
  { id: "teal", name: "Teal", light: "--k-teal-500", dark: "--k-teal-400" },
  {
    id: "indigo",
    name: "Indigo",
    light: "--k-indigo-500",
    dark: "--k-indigo-400",
    whiteText: true,
  },
  { id: "amber", name: "Amber", light: "--k-amber-700", dark: "--k-amber-400", whiteText: true },
  {
    id: "kumkum",
    name: "Kumkum",
    light: "--k-kumkum-700",
    dark: "--k-kumkum-400",
    whiteText: true,
  },
  {
    id: "ink",
    name: "Ink",
    light: "--k-stone-900",
    dark: "--k-stone-25",
    swatch: "--foreground",
    whiteText: true,
  },
] as const satisfies readonly AccentSwatch[];

/** The colour an accent's swatch shows. */
export const swatchOf = (accent: AccentSwatch) => `var(${accent.swatch ?? accent.light})`;

export type AccentId = (typeof accents)[number]["id"];

const ink = "var(--k-stone-900)";
const white = "var(--k-stone-0)";
const mix = (colour: string, share: number, other: string) =>
  `color-mix(in oklab, ${colour} ${share}%, ${other})`;

/** The tokens one accent sets in one mode. Primary actions take the accent's colour too. */
function accentTokens(accent: AccentSwatch, mode: "light" | "dark"): Record<string, string> {
  const fill = `var(${accent[mode]})`;
  const light = mode === "light";
  const onFill = light && accent.whiteText ? white : ink;
  // Away from the text's own colour, so it reads at least as well on hover.
  const hover = mix(fill, 88, onFill === white ? ink : white);
  return {
    "--accent": fill,
    "--accent-hover": hover,
    "--accent-foreground": onFill,
    // Mixed until it meets 4.5:1 on every ground of its mode, the accent's own tint included.
    "--accent-text": light ? mix(fill, 72, ink) : mix(fill, 65, white),
    "--accent-subtle": light ? mix(fill, 10, "var(--surface)") : mix(fill, 20, "var(--background)"),
    "--primary": fill,
    "--primary-hover": hover,
    "--primary-foreground": onFill,
    "--ring": fill,
    "--ring-soft": mix(fill, 25, "transparent"),
    "--focus-ring":
      "0 0 0 var(--ring-width) var(--background), 0 0 0 calc(var(--ring-width) * 2) var(--ring)",
  };
}

/**
 * One block of tokens per accent and mode. `<html>` names the accent, and a part of the page with a
 * mode of its own takes the accent in that mode. Dark comes last, so it wins where both match.
 */
export const accentCss = accents
  .flatMap((accent) =>
    (["light", "dark"] as const).map((mode) => {
      const root = `[data-accent="${accent.id}"]`;
      const own = mode === "light" ? `${root}[data-accent]` : `${root}[data-mode="dark"]`;
      const rules = Object.entries(accentTokens(accent, mode));
      return `${own}, ${root} [data-mode="${mode}"] { ${rules.map(([name, value]) => `${name}: ${value};`).join(" ")} }`;
    }),
  )
  .join("\n");

/** The accents' tokens. The settings page brings them; render them in your app's layout as well. */
export function AccentStyles() {
  return (
    <style href="kolam-accents" precedence="kolam">
      {accentCss}
    </style>
  );
}
