import { controlsByView } from "@internal/ui/contour-lines-views";
import { controlsByLook } from "@internal/ui/fluid-looks";
import { controlsByStyle } from "@internal/ui/glyph-field-looks";
import type { ControlValues, PlaygroundControl } from "./controls.ts";

/**
 * An item that is several things under one name, told apart by one of its props. Its playground
 * shows only the controls the chosen one uses, and choosing another starts from the preset made
 * for it, since the settings of one mean little to the next.
 */
export interface PlaygroundVariants {
  /** The prop that chooses, such as `look`. */
  prop: string;
  /** The preset each choice starts from. */
  presets: Readonly<Record<string, string>>;
  /** The props each choice uses. */
  controls: Readonly<Record<string, readonly string[]>>;
}

/** Each such item's variants, by its name. */
export const playgroundVariants: Readonly<Record<string, PlaygroundVariants>> = {
  fluid: {
    prop: "look",
    // Named here rather than read from the item, whose presets belong to its own code.
    presets: {
      ether: "lotus-pond",
      molten: "lamp-oil",
      chrome: "silver-vessel",
      ferro: "lodestone",
      heat: "summer-road",
      rangoli: "temple-tank",
    },
    controls: controlsByLook,
  },
  "contour-lines": {
    prop: "view",
    presets: { landscape: "nilgiri-dawn", map: "nilgiri-map" },
    controls: controlsByView,
  },
  "glyph-field": {
    prop: "style",
    presets: {
      terminal: "arcade-phosphor",
      gradient: "marigold-horizon",
      neon: "bazaar-neon",
      letters: "monsoon-code",
      calm: "night-letters",
    },
    controls: controlsByStyle,
  },
};

/** The controls the chosen variant uses, in their own order; all of them for any other item. */
export function variantControls(
  variants: PlaygroundVariants | undefined,
  controls: readonly PlaygroundControl[],
  values: ControlValues,
): readonly PlaygroundControl[] {
  const used = variants?.controls[String(values[variants.prop])];
  return used ? controls.filter((control) => used.includes(control.prop)) : controls;
}
