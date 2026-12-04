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
export { type CssOptions, cssVar, generateCss, HIGH_CONTRAST_THEME } from "./generate";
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
  findThemeBlock,
  generateThemeBlock,
  type ThemeBlockOptions,
  themeBlockEnd,
  themeBlockStart,
} from "./theme-block";
export type * from "./types";
export { assertValidTokens, validateTokens } from "./validate";
export { generateDesignTokens } from "./w3c";

/** Kolam's design tokens (the kolam theme), as published in `@kolamui/tokens/tokens.json`. */
export const tokens: Tokens = tokensJson;
