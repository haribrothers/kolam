import tokensJson from "./tokens.json" with { type: "json" };
import type { Tokens } from "./types";

export { cssVar, generateCss, HIGH_CONTRAST_THEME } from "./generate";
export type * from "./types";

/** Kolam's design tokens (the kolam theme), as published in `@kolamui/tokens/tokens.json`. */
export const tokens: Tokens = tokensJson;
