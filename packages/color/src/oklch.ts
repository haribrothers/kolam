/** A colour in OKLCH: lightness 0–1, chroma ≥ 0, hue in degrees. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

type Rgb = [number, number, number];

/** `#RRGGBB` to sRGB channels from 0 to 1. */
export function hexToRgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) throw new Error(`"${hex}" isn't a #RRGGBB colour.`);
  return [1, 2, 3].map((i) => Number.parseInt(match[i] as string, 16) / 255) as Rgb;
}

/** sRGB channels from 0 to 1 to an upper-case `#RRGGBB`, clamping each channel. */
export function rgbToHex(rgb: Rgb): string {
  return `#${rgb
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** Linear sRGB to OKLab (Björn Ottosson's matrices). */
function linearToOklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function hexToOklch(hex: string): Oklch {
  const [L, a, b] = linearToOklab(hexToRgb(hex).map(toLinear) as Rgb);
  const c = Math.hypot(a, b);
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  return { l: L, c, h: h < 0 ? h + 360 : h };
}

function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const rad = (h * Math.PI) / 180;
  return oklabToLinear([l, c * Math.cos(rad), c * Math.sin(rad)]);
}

const EPSILON = 1e-6;
const inRange = (v: number) => v >= -EPSILON && v <= 1 + EPSILON;

/** True when the colour can be shown in sRGB without clipping. */
export function inSrgb(color: Oklch): boolean {
  return oklchToLinear(color).every(inRange);
}

/**
 * The OKLCH colour as `#RRGGBB`. Out of gamut, chroma is lowered (lightness and hue kept) until
 * it fits sRGB, so a ramp step never changes lightness to fit.
 */
export function oklchToHex(color: Oklch): string {
  let fitted = color;
  if (!inSrgb(color)) {
    let low = 0;
    let high = color.c;
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2;
      if (inSrgb({ ...color, c: mid })) low = mid;
      else high = mid;
    }
    fitted = { ...color, c: low };
  }
  return rgbToHex(oklchToLinear(fitted).map(toGamma) as Rgb);
}
