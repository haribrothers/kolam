import { hexToOklch, oklchToHex } from "./oklch";

/** A colour family: step name → `#RRGGBB`. */
export type Family = Record<string, string>;

/**
 * An accent ramp from a seed: the seed sits at `anchor` (500), and every other step keeps the
 * OKLCH lightness of the same step of `reference`, takes the seed's hue, and scales the
 * reference's chroma by the seed's, lowered where needed to stay inside sRGB. A seed equal to the
 * reference's anchor returns the reference itself.
 */
export function accentRamp(seed: string, reference: Family, anchor = "500"): Family {
  const referenceAnchor = reference[anchor];
  if (!referenceAnchor) throw new Error(`The reference ramp has no step ${anchor}.`);
  if (referenceAnchor.toLowerCase() === seed.toLowerCase()) return { ...reference };
  const seedColor = hexToOklch(seed);
  const anchorColor = hexToOklch(referenceAnchor);
  const scale = anchorColor.c > 0 ? seedColor.c / anchorColor.c : 0;
  const out: Family = {};
  for (const [step, hex] of Object.entries(reference)) {
    if (step === anchor) {
      out[step] = seed.toUpperCase();
      continue;
    }
    const ref = hexToOklch(hex);
    out[step] = oklchToHex({ l: ref.l, c: ref.c * scale, h: seedColor.h });
  }
  return out;
}

/**
 * A neutral family that keeps the OKLCH lightness of each `reference` step and takes the given
 * hue and chroma (chroma may depend on the step).
 */
export function tintedFamily(
  reference: Family,
  hue: number,
  chroma: number | ((step: string) => number),
): Family {
  const out: Family = {};
  for (const [step, hex] of Object.entries(reference)) {
    const c = typeof chroma === "number" ? chroma : chroma(step);
    out[step] = oklchToHex({ l: hexToOklch(hex).l, c, h: hue });
  }
  return out;
}
