// The sheen that sweeps across text while something is still working. It is the skeleton's
// shimmer: the same keyframes, one sweep per --duration-loop, linear. The registry build inlines
// what a component uses, so each installed file stays self-contained.

/** One sweep of the sheen. Added to the document once, under the skeleton's name. */
export const shimmerKeyframes =
  "@keyframes kolam-shimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}";

/**
 * A sheen clipped to the text it sits on, one sweep per --duration-loop. With reduced motion the
 * sheen is gone and the text stays as it is.
 */
export const shimmerText = [
  "relative overflow-hidden",
  "after:pointer-events-none after:absolute after:inset-0 after:bg-linear-to-r after:from-transparent after:via-surface/70 after:to-transparent after:content-['']",
  "after:animate-[kolam-shimmer_var(--duration-loop)_linear_infinite] motion-reduce:after:hidden motion-reduce:after:animate-none",
].join(" ");
