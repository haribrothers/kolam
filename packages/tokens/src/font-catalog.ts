import type { FontPackage } from "./fonts";

/** What a curated font is: a text sans, a serif, or a monospace for code. */
export type FontCategory = "sans" | "serif" | "mono";

/** A writing system a font covers. */
export type FontScript = "Latin" | "Cyrillic" | "Greek" | "Devanagari" | "Tamil";

/** One of the open fonts Kolam offers on the Type page, in Studio and in the CLI, all on Fontsource. */
export interface CuratedFont {
  /** The Fontsource id, which is also the name `kolam theme set font=` takes, such as "jetbrains-mono". */
  id: string;
  /** The family name a theme writes, such as "JetBrains Mono". */
  family: string;
  category: FontCategory;
  /** True when Fontsource has a variable package for it. */
  variable: boolean;
  /** The static weights to load when there is no variable package. */
  weights?: readonly number[];
  scripts: readonly FontScript[];
  /** One line on what it suits. */
  note: string;
  /** True for a display face that only suits headings. */
  headingOnly?: true;
  /** True for a font made for Devanagari or Tamil. */
  indic?: true;
}

/**
 * The 40 curated fonts (D-208): 13 sans, 8 serif and 7 mono for Latin text, and 12 for Devanagari
 * and Tamil. Checked against Fontsource on 13 Dec 2026.
 */
export const curatedFonts: readonly CuratedFont[] = [
  {
    id: "geist",
    family: "Geist",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic"],
    note: "Kolam default · clean, neutral",
  },
  {
    id: "inter",
    family: "Inter",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Very readable at small sizes",
  },
  {
    id: "ibm-plex-sans",
    family: "IBM Plex Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "A little technical, wide",
  },
  {
    id: "dm-sans",
    family: "DM Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Rounded and friendly",
  },
  {
    id: "manrope",
    family: "Manrope",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Geometric, open shapes",
  },
  {
    id: "space-grotesk",
    family: "Space Grotesk",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Quirky grotesk for headings",
  },
  {
    id: "plus-jakarta-sans",
    family: "Plus Jakarta Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Soft, modern product sans",
  },
  {
    id: "figtree",
    family: "Figtree",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Light-hearted and legible",
  },
  {
    id: "instrument-sans",
    family: "Instrument Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Crisp, slightly narrow",
  },
  {
    id: "public-sans",
    family: "Public Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Plain and sturdy",
  },
  {
    id: "work-sans",
    family: "Work Sans",
    category: "sans",
    variable: true,
    scripts: ["Latin"],
    note: "Wide, good for short text",
  },
  {
    id: "source-sans-3",
    family: "Source Sans 3",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Humanist, for long reading",
  },
  {
    id: "onest",
    family: "Onest",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Cyrillic"],
    note: "Compact, holds up small",
  },
  {
    id: "source-serif-4",
    family: "Source Serif 4",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Calm text serif, optical sizes",
  },
  {
    id: "fraunces",
    family: "Fraunces",
    category: "serif",
    variable: true,
    scripts: ["Latin"],
    note: "Soft, characterful display serif",
  },
  {
    id: "literata",
    family: "Literata",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Made for reading on screens",
  },
  {
    id: "newsreader",
    family: "Newsreader",
    category: "serif",
    variable: true,
    scripts: ["Latin"],
    note: "Newspaper serif, optical sizes",
  },
  {
    id: "ibm-plex-serif",
    family: "IBM Plex Serif",
    category: "serif",
    variable: false,
    weights: [400, 500, 600, 700],
    scripts: ["Latin", "Cyrillic"],
    note: "Pairs with Plex Sans and Mono",
  },
  {
    id: "instrument-serif",
    family: "Instrument Serif",
    category: "serif",
    variable: false,
    weights: [400],
    scripts: ["Latin"],
    note: "Condensed display, headings only",
    headingOnly: true,
  },
  {
    id: "eb-garamond",
    family: "EB Garamond",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Classic book serif",
  },
  {
    id: "lora",
    family: "Lora",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Cyrillic"],
    note: "Brushed curves, good for body",
  },
  {
    id: "geist-mono",
    family: "Geist Mono",
    category: "mono",
    variable: true,
    scripts: ["Latin", "Cyrillic"],
    note: "Kolam default for code",
  },
  {
    id: "jetbrains-mono",
    family: "JetBrains Mono",
    category: "mono",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Tall x-height, clear 0 and O",
  },
  {
    id: "ibm-plex-mono",
    family: "IBM Plex Mono",
    category: "mono",
    variable: false,
    weights: [400, 500],
    scripts: ["Latin", "Cyrillic"],
    note: "The Plex family's mono",
  },
  {
    id: "fira-code",
    family: "Fira Code",
    category: "mono",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Ligatures for code",
  },
  {
    id: "source-code-pro",
    family: "Source Code Pro",
    category: "mono",
    variable: true,
    scripts: ["Latin", "Cyrillic", "Greek"],
    note: "Pairs with the Source family",
  },
  {
    id: "dm-mono",
    family: "DM Mono",
    category: "mono",
    variable: false,
    weights: [400, 500],
    scripts: ["Latin"],
    note: "Quiet, rounded mono",
  },
  {
    id: "space-mono",
    family: "Space Mono",
    category: "mono",
    variable: false,
    weights: [400, 700],
    scripts: ["Latin"],
    note: "Retro, for short labels",
  },
  {
    id: "noto-sans-devanagari",
    family: "Noto Sans Devanagari",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Devanagari"],
    note: "Kolam's Devanagari fallback",
    indic: true,
  },
  {
    id: "noto-serif-devanagari",
    family: "Noto Serif Devanagari",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Devanagari"],
    note: "Serif Devanagari for headings",
    indic: true,
  },
  {
    id: "noto-sans-tamil",
    family: "Noto Sans Tamil",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Tamil"],
    note: "Kolam's Tamil fallback",
    indic: true,
  },
  {
    id: "noto-serif-tamil",
    family: "Noto Serif Tamil",
    category: "serif",
    variable: true,
    scripts: ["Latin", "Tamil"],
    note: "Serif Tamil for headings",
    indic: true,
  },
  {
    id: "mukta",
    family: "Mukta",
    category: "sans",
    variable: false,
    weights: [400, 500, 600, 700],
    scripts: ["Latin", "Devanagari"],
    note: "Friendly UI sans",
    indic: true,
  },
  {
    id: "hind",
    family: "Hind",
    category: "sans",
    variable: false,
    weights: [400, 500, 600, 700],
    scripts: ["Latin", "Devanagari"],
    note: "Built for UI text",
    indic: true,
  },
  {
    id: "hind-madurai",
    family: "Hind Madurai",
    category: "sans",
    variable: false,
    weights: [400, 500, 600, 700],
    scripts: ["Latin", "Tamil"],
    note: "Hind's Tamil sister",
    indic: true,
  },
  {
    id: "anek-devanagari",
    family: "Anek Devanagari",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Devanagari"],
    note: "Variable width, strong headings",
    indic: true,
  },
  {
    id: "anek-tamil",
    family: "Anek Tamil",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Tamil"],
    note: "Variable width Tamil headings",
    indic: true,
  },
  {
    id: "catamaran",
    family: "Catamaran",
    category: "sans",
    variable: true,
    scripts: ["Latin", "Tamil"],
    note: "Many weights, open Tamil",
    indic: true,
  },
  {
    id: "martel",
    family: "Martel",
    category: "serif",
    variable: false,
    weights: [400, 600, 700],
    scripts: ["Latin", "Devanagari"],
    note: "Text serif with Devanagari",
    indic: true,
  },
  {
    id: "poppins",
    family: "Poppins",
    category: "sans",
    variable: false,
    weights: [400, 500, 600, 700],
    scripts: ["Latin", "Devanagari"],
    note: "Geometric, very familiar",
    indic: true,
  },
];

/** A named heading, body and code font trio, by curated font id. */
export interface FontPairing {
  id: string;
  name: string;
  heading: string;
  body: string;
  code: string;
  /** One line on what it suits. */
  blurb: string;
}

/** The 12 named pairings on the Type page; Kolam is the default. */
export const fontPairings: readonly FontPairing[] = [
  {
    id: "kolam",
    name: "Kolam",
    heading: "geist",
    body: "geist",
    code: "geist-mono",
    blurb: "The default. Neutral and compact, made for interfaces.",
  },
  {
    id: "editorial",
    name: "Editorial",
    heading: "fraunces",
    body: "inter",
    code: "jetbrains-mono",
    blurb: "Soft serif headings over a very readable sans.",
  },
  {
    id: "plex",
    name: "Plex",
    heading: "ibm-plex-serif",
    body: "ibm-plex-sans",
    code: "ibm-plex-mono",
    blurb: "One superfamily in three voices.",
  },
  {
    id: "source",
    name: "Source",
    heading: "source-serif-4",
    body: "source-sans-3",
    code: "source-code-pro",
    blurb: "Adobe's open trio, built to sit together.",
  },
  {
    id: "gazette",
    name: "Gazette",
    heading: "instrument-serif",
    body: "instrument-sans",
    code: "geist-mono",
    blurb: "Tall condensed headlines, crisp body.",
  },
  {
    id: "newsroom",
    name: "Newsroom",
    heading: "newsreader",
    body: "inter",
    code: "geist-mono",
    blurb: "Reporting and long reads.",
  },
  {
    id: "grotesk",
    name: "Grotesk",
    heading: "space-grotesk",
    body: "dm-sans",
    code: "dm-mono",
    blurb: "Playful product headings, rounded text.",
  },
  {
    id: "product",
    name: "Product",
    heading: "manrope",
    body: "manrope",
    code: "jetbrains-mono",
    blurb: "One geometric sans for dashboards.",
  },
  {
    id: "reader",
    name: "Reader",
    heading: "literata",
    body: "public-sans",
    code: "ibm-plex-mono",
    blurb: "Bookish headings, plain body.",
  },
  {
    id: "friendly",
    name: "Friendly",
    heading: "plus-jakarta-sans",
    body: "figtree",
    code: "fira-code",
    blurb: "Warm and soft for consumer apps.",
  },
  {
    id: "devanagari",
    name: "Devanagari",
    heading: "noto-serif-devanagari",
    body: "mukta",
    code: "jetbrains-mono",
    blurb: "Hindi and Marathi beside English.",
  },
  {
    id: "tamil",
    name: "Tamil",
    heading: "anek-tamil",
    body: "hind-madurai",
    code: "geist-mono",
    blurb: "Tamil beside English, both in one font.",
  },
];

/** The curated font with this Fontsource id or family name, if there is one. */
export function curatedFont(idOrFamily: string): CuratedFont | undefined {
  return curatedFonts.find((font) => font.id === idOrFamily || font.family === idOrFamily);
}

/** The npm package that self-hosts a curated font, with the stylesheets to import. */
export function curatedFontPackage(font: CuratedFont): FontPackage {
  const about = { family: font.family, category: font.category, scripts: font.scripts };
  if (font.variable) {
    const name = `@fontsource-variable/${font.id}`;
    return { ...about, package: name, imports: [name], variable: true };
  }
  const name = `@fontsource/${font.id}`;
  const weights = font.weights ?? [400];
  return {
    ...about,
    package: name,
    imports: weights.map((weight) => `${name}/${weight}.css`),
    variable: false,
  };
}

/** The fonts of a theme seed by role, as family names: heading, body (`sans`) and code (`mono`). */
export interface SeedFonts {
  heading: string;
  sans: string;
  mono: string;
}

/** A pairing's fonts as a theme seed names them. */
export function pairingFonts(pairing: FontPairing): SeedFonts {
  const family = (id: string) => curatedFont(id)?.family ?? id;
  return {
    heading: family(pairing.heading),
    sans: family(pairing.body),
    mono: family(pairing.code),
  };
}

/** A pairing's fonts as `--font` and `font=` take them: `<heading>/<body>/<code>` by id. */
export function pairingSpec(pairing: FontPairing): string {
  return `${pairing.heading}/${pairing.body}/${pairing.code}`;
}

/** A font role a theme fills: headings, body text or code. */
export type FontRole = "heading" | "body" | "code";

/**
 * The curated fonts a role can use, in catalog order, as Studio's font lists offer them: text
 * faces (sans and serif) for headings and body, display faces for headings only, and monospace
 * faces for code.
 */
export function curatedFontsFor(role: FontRole): CuratedFont[] {
  return curatedFonts.filter((font) => {
    if (role === "code") return font.category === "mono";
    if (font.category === "mono") return false;
    return role === "heading" || !font.headingOnly;
  });
}
