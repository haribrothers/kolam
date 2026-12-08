// The size, focus, invalid and disabled rules every core component shares. The registry build
// inlines what a component uses, so each installed file stays self-contained.

/** Control heights: sm 32 px, md follows the density (32 / 38 / 44 px), lg 44 px. */
export const controlHeight = {
  sm: "h-control-sm",
  md: "h-control",
  lg: "h-control-lg",
} as const;

/** On touch screens a control's hit area never goes below 44 × 44 px, whatever the density. */
export const touchTarget = "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min";

/**
 * On touch screens a small part (a remove button, a thumb, an icon button inside a field) takes
 * taps across 44 × 44 px without changing how it looks: a clear box centred on it. The part needs
 * a position (relative or absolute), and neighbouring parts need 44 px between their centres.
 */
export const touchHitArea =
  "pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-touch-min pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']";

/**
 * Keyboard focus on buttons, tabs, cards and triggers: a 2 px gap, then the ring. The ring wins
 * over any shadow the control shows when checked, selected or invalid.
 */
export const focusRing =
  "outline-none focus-visible:shadow-focus-ring focus-visible:aria-checked:shadow-focus-ring focus-visible:aria-selected:shadow-focus-ring focus-visible:aria-invalid:shadow-focus-ring";

/**
 * Keyboard and pointer focus on text fields: the border turns ring-coloured with a soft halo, also
 * on an invalid field, which shows its danger border again once focus leaves.
 */
export const fieldFocus =
  "outline-none focus:border-ring focus:shadow-[var(--field-focus-halo,var(--focus-halo))] focus:aria-invalid:border-ring focus:aria-invalid:shadow-[var(--field-focus-halo,var(--focus-halo))]";

/** The same focus on a field drawn by a wrapper around its input. */
export const fieldFocusWithin =
  "focus-within:border-ring focus-within:shadow-[var(--field-focus-halo,var(--focus-halo))] focus-within:has-aria-invalid:border-ring focus-within:has-aria-invalid:shadow-[var(--field-focus-halo,var(--focus-halo))]";

/** An invalid field: the danger border and the invalid halo, in both modes. */
export const invalidField =
  "aria-invalid:border-danger aria-invalid:shadow-[var(--field-invalid-halo,var(--invalid-halo))]";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
export const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";
