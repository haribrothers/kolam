import type { ReactNode } from "react";
import type { SampleLogo } from "../../lib/effect-samples";

/**
 * The made-up companies the marquee's samples show: a plain glyph and the name, in one colour
 * (`currentColor`), so they take the muted foreground of the page they sit on. The glyphs are
 * simple shapes on a 24 × 24 grid, one stroke weight throughout.
 */
const glyphs: Record<SampleLogo["id"], ReactNode> = {
  // A cup with steam rising.
  "saffron-cafe": (
    <>
      <path d="M4 10h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z" />
      <path d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H16.5" />
      <path d="M9 3.5c-1 1.2 1 2.3 0 3.5M13 3.5c-1 1.2 1 2.3 0 3.5" />
    </>
  ),
  // Three drops of rain, falling at a slant.
  monsoon: (
    <>
      <path d="M7 3.5 4.5 9.5M13 3.5 10.5 9.5M19 3.5 16.5 9.5" />
      <path d="M10 13.5 7.5 19.5M16 13.5 13.5 19.5" />
    </>
  ),
  // A wide canopy on a trunk that splits into roots.
  banyan: (
    <>
      <path d="M3 12a9 7 0 0 1 18 0z" />
      <path d="M12 12v8M12 16l-4 4M12 16l4 4" />
    </>
  ),
  // The eye of a feather.
  "peacock-pay": (
    <>
      <path d="M12 2.5c4 3.5 5.5 7 5.5 9.5a5.5 5.5 0 0 1-11 0c0-2.5 1.5-6 5.5-9.5z" />
      <circle cx="12" cy="12.5" r="2.25" />
      <path d="M12 17.5v4" />
    </>
  ),
  // Three petals opening from one point.
  "lotus-studio": (
    <>
      <path d="M12 20c-2.5-2.5-3.5-5.5-3.5-8.5S10 5.5 12 4c2 1.5 3.5 4.5 3.5 7.5S14.5 17.5 12 20z" />
      <path d="M12 20c-3.5 0-7-2.5-8.5-6.5 2.5-.5 5 0 6.5 1.5M12 20c3.5 0 7-2.5 8.5-6.5-2.5-.5-5 0-6.5 1.5" />
    </>
  ),
  // A flask with a line of liquid.
  "indigo-labs": (
    <>
      <path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.2 1.2 0 0 0 1 1.5h12a1.2 1.2 0 0 0 1-1.5l-5.5-9.5v-6" />
      <path d="M7.5 15h9" />
    </>
  ),
};

/** How each name is set: its own weight, case and spacing, as a real wordmark would be. */
const lettering: Record<SampleLogo["id"], string> = {
  "saffron-cafe": "font-semibold tracking-tight",
  monsoon: "font-medium uppercase tracking-[0.18em]",
  banyan: "font-bold lowercase tracking-tight",
  "peacock-pay": "font-semibold",
  "lotus-studio": "font-normal tracking-wide",
  "indigo-labs": "font-mono font-medium tracking-tight",
};

/** A made-up company's glyph on its own, a little taller than the text around it. */
export function WordmarkGlyph({ id }: { id: SampleLogo["id"] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable={false}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[1.35em] shrink-0"
    >
      {glyphs[id]}
    </svg>
  );
}

/**
 * One made-up company's wordmark. `className` sizes it: the glyph is as tall as the name's
 * capitals and a little over.
 */
export function Wordmark({ logo, className }: { logo: SampleLogo; className?: string }) {
  return (
    <span
      data-slot="wordmark"
      className={`inline-flex shrink-0 items-center gap-[0.4em] whitespace-nowrap leading-none ${className ?? ""}`}
    >
      <WordmarkGlyph id={logo.id} />
      <span className={lettering[logo.id]}>{logo.name}</span>
    </span>
  );
}
