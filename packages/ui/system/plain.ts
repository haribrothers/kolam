// When a card effect takes its lights off: high contrast, from the system or from the theme, and
// reduced transparency. The registry build inlines what an item uses.

/** Hides a light in high contrast: the card keeps its own border and surface. */
export const offInContrast =
  "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden";

/** Hides a see-through light in high contrast and with reduced transparency. */
export const offWhenPlain =
  "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden [@media(prefers-reduced-transparency:reduce)]:hidden [[data-transparency=reduce]_&]:hidden";
