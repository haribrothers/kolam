// The size, focus, invalid and disabled rules every core component shares. The registry build
// inlines what a component uses, so each installed file stays self-contained.

/** Control heights: sm 32 px, md follows the density (32 / 38 / 44 px), lg 44 px. */
export const controlHeight = {
  sm: "h-control-sm",
  md: "h-control",
  lg: "h-control-lg",
} as const;

/** On touch screens a control's hit area never goes below 44 px, whatever the density. */
export const touchTarget = "pointer-coarse:min-h-touch-min";

/** Keyboard focus on buttons, tabs, cards and triggers: a 2 px gap, then the ring. */
export const focusRing = "outline-none focus-visible:shadow-focus-ring";

/** Keyboard and pointer focus on text fields: the border turns ring-coloured with a soft halo. */
export const fieldFocus = "outline-none focus:border-ring focus:shadow-focus-halo";

/** An invalid field: the danger border and the invalid halo, in both modes. */
export const invalidField = "aria-invalid:border-danger aria-invalid:shadow-invalid-halo";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
export const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";
