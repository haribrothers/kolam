import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  fieldSurface,
  focusRing,
  invalidField,
  outlineButtonSurface,
  overlayRadius,
  overlaySurface,
  touchHitArea,
  touchTarget,
} from "../../system/control";

type Rgb = [number, number, number];

/** `#RRGGBB` to sRGB channels from 0 to 1. */
function hexToRgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) throw new Error(`"${hex}" isn't a #RRGGBB colour.`);
  return [1, 2, 3].map((i) => Number.parseInt(match[i] as string, 16) / 255) as Rgb;
}

/** sRGB channels from 0 to 1 to an upper-case `#RRGGBB`. */
function rgbToHex(rgb: Rgb): string {
  const part = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${rgb.map(part).join("")}`.toUpperCase();
}

/** WCAG contrast ratio of two `#RRGGBB` colours, or null for anything else. */
function contrastRatio(a: string, b: string): number | null {
  const luminance = (hex: string) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const [r, g, b] = hexToRgb(hex).map((v) =>
      v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
    ) as Rgb;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export const colorPickerStyles = tv({
  slots: {
    trigger: [
      "inline-flex w-full cursor-pointer select-none items-center gap-2 px-2.5 text-foreground text-sm",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      controlHeight.md,
      touchTarget,
      "[--tw-ring-shadow:inset_0_0_#0000] focus-visible:border-ring focus-visible:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))] outline-none",
      "data-popup-open:border-ring data-[state=open]:border-ring",
      disabledControl,
    ],
    triggerSwatch: "size-5 shrink-0 rounded-badge border border-border",
    // A hex code reads left to right in every language, so "#E0502A" never turns into "E0502A#".
    triggerText: "font-mono uppercase [direction:ltr] [unicode-bidi:isolate]",
    // On touch screens the sliders sit 44 px apart, so their thumbs never share a tap.
    panel: "flex w-60 flex-col gap-3 p-3 text-foreground pointer-coarse:gap-8",
    surface: [overlayRadius, overlaySurface],
    popup: [
      "z-(--z-modal) origin-(--transform-origin) outline-none",
      // Fades and grows from 95 %; with reduced motion only the fade is left.
      "transition-[opacity,scale] duration-(--duration-fast) ease-standard",
      "data-ending-style:opacity-0 data-starting-style:opacity-0",
      "motion-safe:data-ending-style:scale-95 motion-safe:data-starting-style:scale-95",
    ],
    area: "relative h-36 w-full cursor-crosshair touch-none select-none rounded-badge",
    thumb: [
      "absolute size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[length:var(--color-picker-thumb-border-width,2px)] shadow-pop ring-1 ring-foreground/30",
      focusRing,
      touchHitArea,
    ],
    track: "relative h-3 w-full cursor-pointer touch-none select-none rounded-full",
    checker:
      "bg-[repeating-conic-gradient(var(--muted)_0%_25%,var(--surface)_0%_50%)] bg-size-[8px_8px]",
    sliderThumb: [
      "absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[length:var(--color-picker-thumb-border-width,2px)] shadow-pop ring-1 ring-foreground/30",
      focusRing,
      touchHitArea,
    ],
    row: "flex items-start gap-2",
    hexField: "flex min-w-0 flex-1 flex-col gap-1",
    hex: [
      "w-full min-w-0 px-2.5 font-mono text-foreground text-sm uppercase [unicode-bidi:plaintext]",
      fieldSurface,
      controlHeight.md,
      touchTarget,
      invalidField,
      fieldFocus,
    ],
    hexError: "text-danger-text text-xs",
    iconButton: [
      "inline-flex shrink-0 cursor-pointer items-center justify-center text-foreground hover:bg-hover",
      outlineButtonSurface,
      controlHeight.md,
      "w-control [&_svg]:size-icon-sm",
      touchTarget,
      focusRing,
    ],
    swatches: "flex flex-wrap gap-2",
    swatch: [
      "size-6 cursor-pointer rounded-badge border border-border pointer-coarse:size-touch-min",
      "aria-pressed:shadow-focus-ring",
      focusRing,
    ],
    contrast:
      "flex items-start gap-1.5 text-xs [&_svg]:mt-px [&_svg]:size-icon-sm [&_svg]:shrink-0",
  },
  variants: {
    level: {
      all: { contrast: "text-success-text" },
      large: { contrast: "text-warning-text" },
      none: { contrast: "text-danger-text" },
    },
  },
});

export interface ColorPickerProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "children"> {
  /** The colour as hex: "#E0502A", or "#E0502A80" with alpha. Use with `onValueChange` to control it. */
  value?: string;
  /** The starting colour when the value is not controlled. Defaults to black. */
  defaultValue?: string;
  /** Called with the new colour as upper-case hex. */
  onValueChange?: (hex: string) => void;
  /** Preset colours shown under the hex field. */
  swatches?: string[];
  /** Shows the opacity slider and allows 8-digit hex. */
  alpha?: boolean;
  /** A background colour (hex) to check the colour's text contrast against. */
  contrastAgainst?: string;
  /** In a popover opened by a trigger (default), or the panel shown in place. */
  variant?: "popover" | "inline";
  /** Where the popover renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Opens the popover on first render. */
  defaultOpen?: boolean;
  /** Submits the hex value under this name in a form. */
  name?: string;
}

export interface Hsva {
  /** Hue, 0 to 360. */
  h: number;
  /** Saturation, 0 to 100. */
  s: number;
  /** Brightness, 0 to 100. */
  v: number;
  /** Opacity, 0 to 1. */
  a: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function hsvToHex({ h, s, v }: Pick<Hsva, "h" | "s" | "v">): string {
  const sat = s / 100;
  const val = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return rgbToHex([f(5), f(3), f(1)]);
}

function hexToHsv(hex: string): Pick<Hsva, "h" | "s" | "v"> {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return { h: (h + 360) % 360, s: max === 0 ? 0 : (delta / max) * 100, v: max * 100 };
}

/** Reads 3, 6 or 8 hex digits, with or without "#". Anything else is null. */
export function parseHex(input: string): { hex: string; a: number } | null {
  const digits = input.trim().replace(/^#/, "");
  if (!/^[0-9a-f]+$/i.test(digits)) return null;
  if (digits.length === 3) {
    return { hex: `#${[...digits].map((d) => d + d).join("")}`.toUpperCase(), a: 1 };
  }
  if (digits.length === 6) return { hex: `#${digits}`.toUpperCase(), a: 1 };
  if (digits.length === 8) {
    return {
      hex: `#${digits.slice(0, 6)}`.toUpperCase(),
      a: Number.parseInt(digits.slice(6), 16) / 255,
    };
  }
  return null;
}

/** The colour as upper-case hex, with an alpha pair only when it is see-through. */
export function formatHex(color: Hsva, alpha: boolean): string {
  const hex = hsvToHex(color);
  if (!alpha || color.a >= 1) return hex;
  const pair = Math.round(clamp(color.a, 0, 1) * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `${hex}${pair}`;
}

function toHsva(value: string | undefined, alpha: boolean): Hsva | null {
  const parsed = value ? parseHex(value) : null;
  if (!parsed) return null;
  return { ...hexToHsv(parsed.hex), a: alpha ? parsed.a : 1 };
}

const white = () => hsvToHex({ h: 0, s: 0, v: 100 });
const black = () => hsvToHex({ h: 0, s: 0, v: 0 });

/** Plain words for the common backgrounds, the hex for anything else. */
function backgroundName(hex: string): string {
  if (hex === white()) return "white";
  if (hex === black()) return "black";
  return hex;
}

/**
 * The text contrast of the colour on a background, rounded down to one decimal so a ratio just
 * under a threshold never reads as passing.
 */
export function describeContrast(
  hex: string,
  against: string,
): { ratio: number; level: "all" | "large" | "none"; text: string } | null {
  const background = parseHex(against);
  if (!background) return null;
  const exact = contrastRatio(hex, background.hex);
  if (exact === null) return null;
  const ratio = Math.floor(exact * 10) / 10;
  const level = ratio >= 4.5 ? "all" : ratio >= 3 ? "large" : "none";
  const verdict =
    level === "all"
      ? "Fine for all text."
      : level === "large"
        ? "Fine for large text only."
        : "Too low for text.";
  return { ratio, level, text: `${ratio}:1 on ${backgroundName(background.hex)}. ${verdict}` };
}

/** The hue track: every hue at full saturation and brightness. */
export function hueGradient(): string {
  const stops = [0, 60, 120, 180, 240, 300, 360].map((h) => hsvToHex({ h, s: 100, v: 100 }));
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

/** The area: saturation left to right, brightness bottom to top, for one hue. */
export function areaGradient(h: number): string {
  return `linear-gradient(to top, ${black()}, transparent), linear-gradient(to right, ${white()}, ${hsvToHex({ h, s: 100, v: 100 })})`;
}

/**
 * Thumbs are white rings on the colour gradients, in both modes: the gradients do not change
 * with the theme, and a thin outline keeps the ring visible on light colours.
 */
export const thumbWhite = white;

/** Arrow keys step by 1, or 10 with Shift; Page keys by 10; Home and End go to the ends. */
function step(event: KeyboardEvent, value: number, min: number, max: number, axis: "x" | "y") {
  const amount = event.shiftKey ? 10 : 1;
  const keys: Record<string, number> =
    axis === "x"
      ? { ArrowRight: amount, ArrowLeft: -amount }
      : { ArrowUp: amount, ArrowDown: -amount };
  if (event.key in keys) return clamp(value + (keys[event.key] as number), min, max);
  return null;
}

/** The colour state, the hex draft and every handler both implementations render with. */
export function useColorPicker({
  value,
  defaultValue,
  onValueChange,
  alpha = false,
}: Pick<ColorPickerProps, "value" | "defaultValue" | "onValueChange" | "alpha">) {
  const fallback: Hsva = { h: 0, s: 0, v: 0, a: 1 };
  const [color, setColor] = useState<Hsva>(() => toHsva(value ?? defaultValue, alpha) ?? fallback);
  const hex = formatHex(color, alpha);
  const [draft, setDraft] = useState(hex);
  const [hexError, setHexError] = useState<string | null>(null);
  const emitted = useRef(hex);
  // The latest colour, so pointer moves between renders build on each other.
  const latest = useRef(color);

  // A controlled value that changes from outside replaces the colour.
  useEffect(() => {
    if (value === undefined || value.toUpperCase() === emitted.current) return;
    const next = toHsva(value, alpha);
    if (!next) return;
    emitted.current = formatHex(next, alpha);
    latest.current = next;
    setColor(next);
    setDraft(formatHex(next, alpha));
    setHexError(null);
  }, [value, alpha]);

  const update = (next: Hsva, keepDraft = false) => {
    latest.current = next;
    setColor(next);
    const nextHex = formatHex(next, alpha);
    if (!keepDraft) {
      setDraft(nextHex);
      setHexError(null);
    }
    if (nextHex !== emitted.current) {
      emitted.current = nextHex;
      onValueChange?.(nextHex);
    }
  };

  const setHex = (input: string, keepDraft = false) => {
    const parsed = parseHex(input);
    if (!parsed) return false;
    // Pure greys keep the hue the person had, so the hue slider does not jump to red.
    const hsv = hexToHsv(parsed.hex);
    const h = hsv.s === 0 || hsv.v === 0 ? color.h : hsv.h;
    update({ ...hsv, h, a: alpha ? parsed.a : 1 }, keepDraft);
    return true;
  };

  const dragOn = (axis: "area" | "hue" | "alpha") => (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.currentTarget;
    const thumb = target.querySelector<HTMLElement>("[role=slider]");
    const move = (clientX: number, clientY: number) => {
      const rect = target.getBoundingClientRect();
      const x = rect.width ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
      const y = rect.height ? clamp((clientY - rect.top) / rect.height, 0, 1) : 0;
      const current = latest.current;
      update(
        axis === "area"
          ? { ...current, s: x * 100, v: (1 - y) * 100 }
          : axis === "hue"
            ? { ...current, h: x * 360 }
            : { ...current, a: x },
      );
    };
    event.preventDefault();
    thumb?.focus();
    target.setPointerCapture?.(event.pointerId);
    move(event.clientX, event.clientY);
    const onMove = (e: globalThis.PointerEvent) => move(e.clientX, e.clientY);
    const onUp = () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  const onAreaKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const s = step(event, color.s, 0, 100, "x");
    const v = step(event, color.v, 0, 100, "y");
    if (s === null && v === null) return;
    event.preventDefault();
    update({ ...color, s: s ?? color.s, v: v ?? color.v });
  };

  const onHueKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const h = step(event, color.h, 0, 360, "x") ?? step(event, color.h, 0, 360, "y");
    if (h === null) return;
    event.preventDefault();
    update({ ...color, h });
  };

  const onAlphaKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const a = step(event, color.a * 100, 0, 100, "x") ?? step(event, color.a * 100, 0, 100, "y");
    if (a === null) return;
    event.preventDefault();
    update({ ...color, a: a / 100 });
  };

  const onHexChange = (input: string) => {
    setDraft(input);
    const digits = input.trim().replace(/^#/, "");
    // Six or eight digits apply as typed; three wait for Enter or blur, as they may be the start of six.
    if (digits.length === 6 || digits.length === 8) {
      if (setHex(input, true)) setHexError(null);
    }
  };

  const commitHex = () => {
    if (setHex(draft)) return;
    setHexError("Enter 3, 6 or 8 hex digits");
  };

  return {
    color,
    hex,
    opaqueHex: hsvToHex(color),
    draft,
    hexError,
    setHex,
    dragOn,
    onAreaKeyDown,
    onHueKeyDown,
    onAlphaKeyDown,
    onHexChange,
    commitHex,
  };
}

/** Whether this browser has the EyeDropper API; checked after mount so server and client agree. */
export function useEyeDropper(onPick: (hex: string) => void) {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof window !== "undefined" && "EyeDropper" in window);
  }, []);
  const pick = async () => {
    const EyeDropper = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      }
    ).EyeDropper;
    if (!EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      onPick(result.sRGBHex);
    } catch {
      // The person pressed Escape; nothing changes.
    }
  };
  return { supported, pick };
}
