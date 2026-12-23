import type { PageTransitionStyle } from "@kolamui/motion/transition";

/** Every way one page gives way to the next. */
export const changeStyles = [
  "fade",
  "slide",
  "wipe",
  "iris",
  "kolam",
] as const satisfies PageTransitionStyle[];

export const isChangeStyle = (style: string): style is PageTransitionStyle =>
  (changeStyles as readonly string[]).includes(style);
