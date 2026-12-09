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
 * Keyboard focus on a control with a token shadow, such as shadow-[shadow:var(--button-shadow,0_0_#0000)]:
 * the ring takes Tailwind's ring slot in the same box-shadow list, so a shadow a look gives the
 * control still shows outside the ring. The control's shadow class writes the list.
 */
export const focusRingLayered = "outline-none focus-visible:[--tw-ring-shadow:var(--focus-ring)]";

/**
 * The control style every field shares: text fields, select triggers, comboboxes and pickers draw
 * their corners, border, fill and shadow from the --field-* tokens, which fall back to the control
 * tokens and then to the Flat values. A look sets the tokens once (outline, filled, or filled with
 * a bottom rule) and every field follows; no field has a variant for a look.
 */
export const fieldSurface =
  "rounded-[var(--field-radius,var(--radius-control))] border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] bg-[var(--field-bg,var(--surface))] shadow-[shadow:var(--field-shadow,0_0_#0000)]";

/**
 * Keyboard and pointer focus on a field: the border turns ring-coloured and the focus halo
 * (--field-focus-halo) joins the field's shadow in one box-shadow list, also on an invalid field,
 * which shows its danger border again once focus leaves. At rest the ring slot holds an empty
 * inset shadow, so the halo's inset edge fades in instead of jumping.
 */
export const fieldFocus =
  "outline-none [--tw-ring-shadow:inset_0_0_#0000] focus:border-ring focus:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))] focus:aria-invalid:border-ring focus:aria-invalid:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]";

/** The same focus on a field drawn by a wrapper around its input. */
export const fieldFocusWithin =
  "[--tw-ring-shadow:inset_0_0_#0000] focus-within:border-ring focus-within:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))] focus-within:has-aria-invalid:border-ring focus-within:has-aria-invalid:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]";

/** An invalid field: the danger border and the invalid halo (--field-invalid-halo), in both modes. */
export const invalidField =
  "[--tw-ring-shadow:inset_0_0_#0000] aria-invalid:border-danger aria-invalid:[--tw-ring-shadow:var(--field-invalid-halo,var(--invalid-halo))]";

/** The same on a field drawn by a wrapper around an invalid input. */
export const invalidFieldWithin =
  "[--tw-ring-shadow:inset_0_0_#0000] has-aria-invalid:border-danger has-aria-invalid:[--tw-ring-shadow:var(--field-invalid-halo,var(--invalid-halo))]";

/** An invalid checkbox or radio: the danger border and the invalid halo, in both modes. */
export const invalidControl = "aria-invalid:border-danger aria-invalid:shadow-invalid-halo";

/**
 * The surface every overlay shares (menus, popovers, select and picker popups, dialogs, sheets,
 * toasts): border, fill, shadow and blur from the --overlay-* tokens, which fall back to the
 * surface tokens and then to the Flat values. Corners are set with it, since a few overlays round
 * only some of theirs.
 */
export const overlaySurface =
  "border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]";

/**
 * A control drawn like an outline Button, such as a toast's action or a picker's icon button: its
 * corners, border and fill from the button tokens, then the control tokens.
 */
export const outlineButtonSurface =
  "rounded-[var(--button-radius,var(--radius-control))] border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))] bg-[var(--button-outline-bg,var(--surface))]";

/** An overlay's corners: --overlay-radius, then the overlay radius. */
export const overlayRadius = "rounded-[var(--overlay-radius,var(--radius-overlay))]";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
export const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";
