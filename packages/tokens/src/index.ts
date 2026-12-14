import tokensJson from "./tokens.json" with { type: "json" };
import type { Tokens } from "./types";

export {
  checkContrast,
  checkStatedRatios,
  colorIn,
  colorModes,
  contrastRatio,
  roundDown,
} from "./contrast";
export { generateFigmaVariables } from "./figma";
export {
  type CuratedFont,
  curatedFont,
  curatedFontPackage,
  curatedFonts,
  curatedFontsFor,
  type FontCategory,
  type FontPairing,
  type FontRole,
  type FontScript,
  fontPairings,
  pairingFonts,
  pairingSpec,
  type SeedFonts,
} from "./font-catalog";
export {
  type FontLookup,
  type FontPackage,
  fontImports,
  fontPackage,
  fontPackages,
  type IndicFallback,
  indicFallbacks,
  indicFallbacksFor,
  indicOn,
  type ThemeFonts,
  themeFonts,
} from "./fonts";
export { type CssOptions, cssVar, generateCss, HIGH_CONTRAST_THEME } from "./generate";
export {
  findGoogleFamily,
  type GoogleCategory,
  type GoogleFamily,
  googleFontLookup,
  googleFontPackage,
  staticWeights,
  typeScaleWeights,
} from "./google-fonts";
export {
  type BackdropHint,
  type BuiltInLookId,
  backdropHints,
  builtInLook,
  builtInLookIds,
  type ChromeScroll,
  checkSeeThrough,
  chromeKeyframes,
  chromeScroll,
  findLookBlock,
  findScopedLookBlock,
  generateLookBlock,
  generateLooksCss,
  hintTextTokens,
  isBuiltInLook,
  type LookBlockOptions,
  lookBlockEnd,
  lookBlockStart,
  lookHints,
  lookProblems,
  lookTokenNames,
  type SeeThroughLayer,
  type SeeThroughProblem,
  scopedLookBlockEnd,
  scopedLookBlockStart,
  seeThroughLayers,
  seeThroughTextMinimum,
  withSeeThroughContrast,
} from "./looks";
export {
  isMotionScheme,
  type MotionScheme,
  motionSchemeDeclarations,
  motionSchemes,
  motionSchemeValues,
  withMotionScheme,
} from "./motion-schemes";
export {
  type Density,
  densities,
  generateProjectCss,
  type LayoutStyle,
  layoutStyles,
  type ProjectSettings,
  type Radius,
  radii,
} from "./project";
export { generateTailwindTheme } from "./tailwind";
export {
  builtInThemeFiles,
  findScopedBlock,
  findThemeBlock,
  generateScopedThemeBlock,
  generateThemeBlock,
  scopedBlockEnd,
  scopedBlockStart,
  type ThemeBlockOptions,
  themeBlockEnd,
  themeBlockStart,
  themeFile,
} from "./theme-block";
export {
  builtInTheme,
  fontStack,
  generateTheme,
  generateThemeFromSeed,
  neutralFamilyNames,
  type ThemeFile,
  type ThemeValue,
  themeTokens,
  withIndicFallbacks,
} from "./themes";
export type * from "./types";
export { assertValidTokens, validateTokens } from "./validate";
export { generateDesignTokens } from "./w3c";

/** Kolam's design tokens (the kolam theme), as published in `@kolamui/tokens/tokens.json`. */
// A JSON import types every look with the keys of all of them; each look is a plain token map.
const looks = tokensJson.looks as unknown as Tokens["looks"];
export const tokens: Tokens = { ...tokensJson, looks };

/** The free built-in theme ids, in their listed order. Pro themes come later. */
export function freeThemeIds(source: Tokens = tokens): string[] {
  return source.themes.builtIn.filter((t) => t.tier === "free").map((t) => t.id);
}
