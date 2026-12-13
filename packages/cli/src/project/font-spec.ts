import { KolamError } from "@kolamui/registry";
import { curatedFonts, findGoogleFamily, type SeedFonts } from "@kolamui/tokens";
import { googleFamilies } from "./google-fonts";

/** The roles of `<heading>/<body>/<code>`, in that order, with the seed key each sets. */
const roles = [
  { key: "heading", name: "heading" },
  { key: "sans", name: "body" },
  { key: "mono", name: "code" },
] as const;

/** A font Kolam can install: its Fontsource id and the family name a theme writes. */
export interface KnownFont {
  id: string;
  family: string;
}

/**
 * The font a name means, by Fontsource id or family name in any case: a curated font, else a
 * Google Fonts family that has a Fontsource package, from the list the CLI ships with.
 */
export function findFont(name: string): KnownFont | undefined {
  const wanted = name.trim().toLowerCase();
  const slug = wanted.replace(/\s+/g, "-");
  const curated = curatedFonts.find(
    (font) => font.id === slug || font.family.toLowerCase() === wanted,
  );
  if (curated) return curated;
  const google = findGoogleFamily(googleFamilies(), name);
  return google?.fontsource ? { id: google.fontsource, family: google.family } : undefined;
}

/** The family a font name means, or an E_VALIDATION naming it when Kolam can't install it. */
export function fontFamily(name: string, path: string): string {
  const font = findFont(name);
  if (font) return font.family;
  throw new KolamError(
    "E_VALIDATION",
    `No Fontsource package for ${name}. Pick another font or self-host it by hand.`,
    { fields: [{ path, message: "Pick a font from kolamui.com/type." }] },
  );
}

/**
 * Reads `<heading>/<body>/<code>`: three font ids or family names, `-` keeping a role as it is.
 * Returns the family of each role it sets; throws E_VALIDATION, naming the flag or setting, for
 * any other shape or a font with no Fontsource package.
 */
export function parseFontSpec(value: string, path: string): Partial<SeedFonts> {
  const parts = value.split("/").map((part) => part.trim());
  if (parts.length !== 3 || parts.some((part) => part === "")) {
    throw new KolamError(
      "E_VALIDATION",
      `${path} takes three fonts as <heading>/<body>/<code>, such as fraunces/inter/jetbrains-mono. Use - to keep one as it is.`,
      { fields: [{ path, message: "Use <heading>/<body>/<code>." }] },
    );
  }
  if (parts.every((part) => part === "-")) {
    throw new KolamError(
      "E_VALIDATION",
      `Name at least one font in ${path}, such as fraunces/-/-.`,
      {
        fields: [{ path, message: "Name at least one font." }],
      },
    );
  }
  const fonts: Partial<SeedFonts> = {};
  roles.forEach((role, i) => {
    const part = parts[i] as string;
    if (part !== "-") fonts[role.key] = fontFamily(part, path);
  });
  return fonts;
}

/** The fonts as a person reads them: "Fraunces for headings, Inter for body and JetBrains Mono for code". */
export function describeFonts(fonts: Partial<SeedFonts>): string {
  const named = roles.flatMap((role) =>
    fonts[role.key]
      ? [`${fonts[role.key]} for ${role.name === "heading" ? "headings" : role.name}`]
      : [],
  );
  if (named.length <= 1) return named.join("");
  return `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
}
