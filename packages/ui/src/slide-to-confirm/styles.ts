import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

/** A state change fades in; the shimmer runs across the label at rest. */
export const slideToConfirmKeyframes =
  "@keyframes slide-confirm-in{from{opacity:0}}@keyframes slide-confirm-shimmer{from{background-position:150% 0}to{background-position:-50% 0}}";

export const slideToConfirmStyles = tv({
  slots: {
    root: "relative flex w-full flex-col items-center gap-3 select-none",
    track:
      // Only the change to done fades; the colour a theme sets on arrival shows at once.
      "relative w-full overflow-hidden transition-none in-data-[phase=done]:transition-colors duration-(--duration-slow) ease-standard",
    ring: "pointer-events-none absolute inset-0 border border-(--k-danger) [border-radius:inherit]",
    trail: "absolute inset-y-0 start-0 [border-radius:inherit]",
    label: "absolute inset-0 flex items-center justify-center gap-2 pe-4 font-medium text-base",
    fade: "flex min-w-0 items-center gap-2 animate-[slide-confirm-in_var(--duration-fast)_var(--ease-standard)_both]",
    handle: [
      "absolute flex touch-none items-center justify-center transition-none aria-disabled:transition-colors duration-(--duration-slow) ease-standard",
      "cursor-grab active:cursor-grabbing aria-disabled:cursor-progress",
      focusRing,
    ],
    icon: "size-6 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]",
    caption: "flex min-h-6 items-center gap-2 font-medium text-base",
  },
});

/** The track's height, the handle's size and the art inside it, by size. Never under 44 px. */
export const slideSizes = {
  sm: { height: 52, handle: 44, pad: 64 },
  md: { height: 60, handle: 52, pad: 80 },
  lg: { height: 72, handle: 64, pad: 96 },
} as const;

export interface SlideToConfirmProps
  extends Omit<ComponentProps<"div">, "children" | "style" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "pay"
   */
  preset?: "pay" | "delete" | "unlock" | "check-in" | "send" | "fling";
  /** Runs once the handle reaches the end. While its promise is pending the handle shows Kolam's spinner; if it rejects, the error label shows. */
  onConfirm?: () => unknown;
  /**
   * What the track says, and the button's name.
   * @default "Slide to pay"
   */
  label?: string;
  /**
   * What the track says once it is done.
   * @default "Paid"
   */
  doneLabel?: string;
  /**
   * What the track says when `onConfirm` fails.
   * @default "Payment didn't go through"
   */
  errorLabel?: string;
  /**
   * The mark on the handle.
   * @default "arrow"
   */
  icon?: "arrow" | "chevrons" | "dot" | "none";
  /**
   * Slide the handle to the end, or pull it back and let go like a sling.
   * @default "slide"
   */
  style?: "slide" | "sling";
  /**
   * The track's height and the handle's size.
   * @default "md"
   */
  size?: "md" | "sm" | "lg";
  /**
   * The longest the track grows, in px.
   * @default 320
   */
  width?: number;
  /**
   * The corners, from the theme's radii or `customRadius`.
   * @default "pill"
   */
  radius?: "pill" | "card" | "control" | "badge" | "none" | "custom";
  /**
   * The corners in px when `radius` is `custom`.
   * @default 14
   */
  customRadius?: number;
  /**
   * How the label gives way to the handle: fading as it passes, wiped away, or with a shimmer at rest.
   * @default "fade"
   */
  labelEffect?: "fade" | "wipe" | "shimmer";
  /**
   * The track's colour.
   * @default "muted"
   */
  trackColor?:
    | "muted"
    | "primary"
    | "success"
    | "danger"
    | "accent-subtle"
    | "success-subtle"
    | "danger-subtle"
    | ColorToken
    | CssColor;
  /**
   * The handle's colour.
   * @default "primary"
   */
  handleColor?:
    | "muted"
    | "primary"
    | "success"
    | "danger"
    | "accent-subtle"
    | "success-subtle"
    | "danger-subtle"
    | ColorToken
    | CssColor;
  /**
   * The track's colour once done.
   * @default "success"
   */
  successColor?:
    | "muted"
    | "primary"
    | "success"
    | "danger"
    | "accent-subtle"
    | "success-subtle"
    | "danger-subtle"
    | ColorToken
    | CssColor;
  /**
   * The error's colour, when it reads at 4.5:1; otherwise the plain text colour.
   * @default "danger"
   */
  dangerColor?:
    | "muted"
    | "primary"
    | "success"
    | "danger"
    | "accent-subtle"
    | "success-subtle"
    | "danger-subtle"
    | ColorToken
    | CssColor;
  /**
   * How far along the track, in percent, a let-go confirms.
   * @default 85
   */
  threshold?: number;
  /**
   * How much the handle bounces as it slides back: 0 settles, 1 swings.
   * @default 0.35
   */
  returnBounce?: number;
  /**
   * How fast the handle snaps to the end.
   * @default "base"
   */
  snapSpeed?: "base" | "quick" | "slow";
  /**
   * How much heavier the track gets past its middle: 0 is even, 1 twice as heavy.
   * @default 0.2
   */
  resistance?: number;
  /**
   * How far the track squashes as the handle lands.
   * @default 0.04
   */
  landingDip?: number;
  /**
   * How long the done state stays, in ms, before it resets; 0 keeps it.
   * @default 2400
   */
  hold?: number;
  /**
   * How far, in px, a sling is pulled before it is armed.
   * @default 56
   */
  armAt?: number;
  /**
   * The longest a sling pulls, in px.
   * @default 110
   */
  maxPull?: number;
  /**
   * How far past the centre a sling flies, as a share of its pull.
   * @default 0.8
   */
  recoil?: number;
  /**
   * Which way a sling may be pulled.
   * @default "any"
   */
  axis?: "any" | "horizontal" | "vertical";
  /**
   * What a sling throws out as it lets go.
   * @default "pulli"
   */
  burst?: "pulli" | "petals" | "none";
  /**
   * How many pieces the burst throws.
   * @default 10
   */
  burstCount?: number;
  /**
   * Whether a tap on a sling confirms.
   * @default false
   */
  tapSends?: boolean;
}
