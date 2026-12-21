import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** The caret blinks once a second while the field has focus, as a straight field's does. */
export const arcInputKeyframes = "@keyframes arc-input-blink{50%{opacity:0}}";

export const arcInputStyles = tv({
  slots: {
    root: "flex w-full max-w-sm flex-col gap-1.5",
    label: "font-medium text-foreground text-sm",
    // Switched off, the whole drawing dims, as a straight field does, and keeps no hover.
    stage:
      "group/arc relative w-full cursor-text touch-manipulation has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-(--opacity-disabled)",
    art: "pointer-events-none block w-full overflow-visible",
    band: [
      "fill-[var(--field-bg,var(--surface))] group-has-[input:disabled]/arc:fill-muted stroke-[var(--field-border-color,var(--border-color-control,var(--input)))] [stroke-linejoin:round] [stroke-width:1]",
      "transition-[stroke] duration-(--duration-fast) ease-standard",
      "group-hover/arc:group-has-[input:enabled]/arc:stroke-input-hover group-focus-within/arc:stroke-ring",
    ],
    halo: "fill-none stroke-ring-soft opacity-0 [stroke-linejoin:round] [stroke-width:5] group-focus-within/arc:opacity-100 transition-opacity duration-(--duration-fast)",
    text: "fill-foreground text-base",
    placeholder: "fill-placeholder text-base",
    selection: "fill-none stroke-accent-subtle",
    caret:
      "stroke-foreground opacity-0 [stroke-width:1.5] group-focus-within/arc:opacity-100 group-focus-within/arc:animate-[arc-input-blink_1s_steps(1)_infinite]",
    // The real field: over the drawing, read by screen readers and typed into, but not seen. Its
    // text, placeholder, caret and selection are clear rather than the field faded out, so it
    // still reports the opacity it is drawn at.
    input:
      "absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none placeholder:text-transparent selection:bg-transparent selection:text-transparent disabled:cursor-not-allowed",
  },
});

export interface ArcInputProps extends Omit<ComponentProps<"input">, "size"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "welcome"
   */
  preset?: "welcome" | "flat-ish" | "smile";
  /**
   * The field's name, shown above it.
   * @default "Your name"
   */
  label?: string;
  /**
   * How far the field bows, as a share of its width: 0 is straight, 0.3 the most.
   * @default 0.15
   */
  curve?: number;
  /**
   * Which way it bows: rising in the middle, or dipping.
   * @default "arch"
   */
  bend?: "arch" | "smile";
}
