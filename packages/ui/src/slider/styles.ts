import type { HTMLAttributes } from "react";
import { tv } from "tailwind-variants";
import { readSpring, springEasing, springReduced } from "../../system/spring";

export const sliderStyles = tv({
  slots: {
    root: [
      "relative flex w-full touch-none select-none flex-col gap-2",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
    ],
    control: "relative flex h-5 w-full items-center",
    track: "relative h-1 w-full grow rounded-full bg-track",
    range: "absolute h-full rounded-full bg-primary",
    thumb: [
      "group/thumb block size-4.5 cursor-grab rounded-full border-[length:var(--slider-thumb-border-width,2px)] border-primary bg-surface outline-none",
      "transition-shadow duration-(--duration-fast) ease-standard active:cursor-grabbing",
      "focus-visible:shadow-focus-ring has-focus-visible:shadow-focus-ring",
    ],
    tooltip: [
      "pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap",
      "rounded-badge bg-primary px-1.5 py-0.5 font-medium text-primary-foreground text-xs tabular-nums",
      "transition-opacity duration-(--duration-fast) ease-standard",
    ],
    marks: "relative h-4 w-full text-muted-foreground text-xs tabular-nums",
    mark: "absolute top-0 -translate-x-1/2 rtl:translate-x-1/2",
  },
  variants: {
    showValue: {
      true: { tooltip: "opacity-100" },
      false: {
        tooltip:
          "opacity-0 group-focus-within/thumb:opacity-100 group-data-dragging/thumb:opacity-100",
      },
    },
  },
  defaultVariants: { showValue: false },
});

interface SliderSharedProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "defaultValue" | "dir" | "color"> {
  min?: number;
  max?: number;
  step?: number;
  /** Labelled values under the track, such as [0, 25, 50, 75, 100]. */
  marks?: number[];
  /** Keeps the value tooltip above each thumb visible; otherwise it shows while a thumb is focused or dragged. */
  showValue?: boolean;
  /** Names each thumb of a range slider. Defaults to "Minimum" and "Maximum". */
  thumbLabels?: string[];
  disabled?: boolean;
  /** Submits the value with its form under this name. */
  name?: string;
  /** Formats the value in the tooltip and for assistive technology. */
  format?: Intl.NumberFormatOptions;
  /** The starting value of an uncontrolled slider: one number, or two for a range. */
  defaultValue?: number | number[];
}

export interface SliderProps extends SliderSharedProps {
  /** One number for a single thumb, or two for a range. */
  value?: number | number[];
  onValueChange?: (value: number | number[]) => void;
}

/** The Radix variant always takes and gives an array, one value per thumb. */
export interface RadixSliderProps extends SliderSharedProps {
  value?: number[];
  onValueChange?: (value: number[]) => void;
}

/** Page Up / Page Down and Shift + arrow move by a tenth of the range, never less than one step. */
export function largeStepOf(min: number, max: number, step: number): number {
  return Math.max(step, Math.round((max - min) / 10 / step) * step);
}

export function percentOf(value: number, min: number, max: number): number {
  return ((value - min) / (max - min)) * 100;
}

export function formatValue(
  value: number,
  format?: Intl.NumberFormatOptions,
  locale?: string,
): string {
  return new Intl.NumberFormat(locale, format).format(value);
}

/** A length moment token on an element, in px; 0 when unset. */
function lengthOf(element: Element, token: string): number {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue(token)) || 0;
}

/**
 * A ref for the slider's control (its track and thumbs) that plays two moments while a thumb is
 * dragged with a pointer. With --slider-overdrag above 0, dragging past either end stretches the
 * track up to that far toward the pointer, and it springs back with --spring-snappy on release;
 * the value stays at the end. With --slider-wake-opacity above 0, a fading wake in `accent` trails
 * behind the dragged thumb, which itself stays exactly at the value. With reduced motion neither
 * shows. Returns the clean-up React runs when the control goes.
 */
export function sliderMoments(control: HTMLElement | null): (() => void) | undefined {
  if (!control) return undefined;
  let dragging = false;
  let stretch = 0;
  let origin = "left";
  let frame = 0;
  let tail: number | null = null;
  let head = 0;
  let wake: HTMLSpanElement | null = null;

  const thumbOf = (x: number) => {
    const thumbs = [...control.querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]')];
    const focused = thumbs.find((thumb) => thumb.contains(document.activeElement));
    if (focused) return focused;
    const centre = (thumb: HTMLElement) => {
      const box = thumb.getBoundingClientRect();
      return Math.abs(box.left + box.width / 2 - x);
    };
    return thumbs.sort((a, b) => centre(a) - centre(b))[0];
  };

  const drawWake = () => {
    frame = 0;
    if (!wake || tail === null) return;
    const box = (wake.parentElement ?? control).getBoundingClientRect();
    tail += (head - tail) * 0.14;
    const from = Math.min(tail, head) - box.left;
    const width = Math.abs(head - tail);
    const leftward = head < tail;
    wake.style.left = `${from}px`;
    wake.style.width = `${width}px`;
    wake.style.background = `linear-gradient(to ${leftward ? "left" : "right"}, transparent, var(--accent))`;
    if (dragging || width > 0.5) frame = requestAnimationFrame(drawWake);
    else {
      wake.remove();
      wake = null;
      tail = null;
    }
  };

  const onMove = (event: PointerEvent) => {
    if (!dragging) return;
    const box = control.getBoundingClientRect();
    const reach = lengthOf(control, "--slider-overdrag");
    if (reach > 0) {
      const past = event.clientX > box.right ? event.clientX - box.right : box.left - event.clientX;
      // A rubber band: it gives a little at first and never more than the moment allows.
      stretch = past > 0 ? reach * Math.tanh(past / (reach * 4)) : 0;
      origin = event.clientX > box.right ? "left" : "right";
      control.style.transformOrigin = origin;
      control.style.scale = stretch > 0 ? `${1 + stretch / control.offsetWidth} 1` : "";
    }
    const opacity =
      Number.parseFloat(getComputedStyle(control).getPropertyValue("--slider-wake-opacity")) || 0;
    if (opacity > 0) {
      const thumb = thumbOf(event.clientX);
      if (!thumb) return;
      const t = thumb.getBoundingClientRect();
      head = t.left + t.width / 2;
      if (!wake) {
        wake = document.createElement("span");
        wake.setAttribute("aria-hidden", "true");
        wake.setAttribute("data-slot", "slider-wake");
        Object.assign(wake.style, {
          position: "absolute",
          top: "50%",
          height: "6px",
          translate: "0 -50%",
          borderRadius: "var(--radius-full)",
          pointerEvents: "none",
          opacity: String(opacity),
        });
        // Inside the track, after its fill and before the thumbs, so it shows over the track and
        // under the thumb.
        const track = control.firstElementChild ?? control;
        const thumb0 = track.querySelector('[data-slot="slider-thumb"]');
        track.insertBefore(wake, thumb0);
        tail = head;
      }
      if (!frame) frame = requestAnimationFrame(drawWake);
    }
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (stretch > 0 && typeof control.animate === "function") {
      const from = control.style.scale;
      control.style.scale = "";
      control.animate(
        [
          { scale: from, transformOrigin: origin },
          { scale: "1 1", transformOrigin: origin },
        ],
        springEasing(readSpring(control, "--spring-snappy", [500, 32])),
      );
    } else control.style.scale = "";
    stretch = 0;
  };

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0 || springReduced(control)) return;
    if (control.closest("[data-disabled]")) return;
    dragging = true;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  control.addEventListener("pointerdown", onDown);
  return () => {
    control.removeEventListener("pointerdown", onDown);
    onUp();
    cancelAnimationFrame(frame);
    wake?.remove();
  };
}
