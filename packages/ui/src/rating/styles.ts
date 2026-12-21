import {
  type CSSProperties,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { readSpring, springEasing, springReduced } from "../../system/spring";
import type { IconName } from "../icon";

export const ratingStyles = tv({
  slots: {
    field: "inline-flex flex-col items-start gap-1.5",
    label: "font-medium text-foreground text-sm",
    // The ring wraps the whole group, whichever star holds focus.
    root: [
      "inline-flex items-center rounded-badge outline-none",
      "has-focus-visible:shadow-focus-ring data-state-focus:shadow-focus-ring",
      "data-disabled:opacity-(--opacity-disabled)",
      // A finger dragged across the stars moves the preview instead of scrolling sideways.
      "pointer-coarse:touch-pan-y",
    ],
    star: [
      "relative inline-grid shrink-0 place-items-center",
      "pointer-coarse:size-touch-min",
      // The star under the pointer lifts 2 px toward it and settles with --spring-snappy, sampled
      // into --rating-spring by the component. With reduced motion nothing moves.
      "motion-safe:[translate:var(--rating-lift-x,0px)_var(--rating-lift-y,0px)]",
      "motion-safe:transition-[translate] motion-safe:duration-(--rating-spring-time,var(--duration-fast)) motion-safe:ease-(--rating-spring,var(--ease-standard))",
    ],
    empty: "text-muted-foreground/40",
    // Filled stars sit over the empty one: a whole star, or the starting half of one. The preview
    // fades in over --duration-fast, with reduced motion too, since a fade moves nothing.
    fill: [
      "pointer-events-none absolute inset-0 grid place-items-center text-warning opacity-0",
      "transition-opacity duration-(--duration-fast) ease-standard",
      "data-[fill=full]:opacity-100",
    ],
    half: [
      "pointer-events-none absolute inset-0 grid place-items-center text-warning opacity-0",
      "transition-opacity duration-(--duration-fast) ease-standard",
      "[clip-path:inset(0_50%_0_0)] rtl:[clip-path:inset(0_0_0_50%)]",
      "data-[fill=half]:opacity-100",
    ],
    // The radios are clear boxes over the star: the whole star, or each half with allowHalf.
    radio: [
      "absolute inset-y-0 cursor-pointer outline-none",
      "data-disabled:cursor-not-allowed data-[disabled]:cursor-not-allowed",
    ],
    hidden: "sr-only",
    error: "text-danger text-xs",
  },
  variants: {
    size: {
      sm: { star: "size-4", root: "gap-0.5" },
      md: { star: "size-5", root: "gap-1" },
      lg: { star: "size-6", root: "gap-1" },
    },
    readOnly: {
      true: { root: "has-focus-visible:shadow-none" },
      false: { root: "cursor-pointer" },
    },
  },
  defaultVariants: { size: "md", readOnly: false },
});

/** The star sizes in px, for the icon. */
export const starSize = { sm: 16, md: 20, lg: 24 } as const;

/**
 * Where a radio sits over its star: all of it, or its starting or ending half. On a touch screen
 * a half is too narrow to tap, so the whole star is one 44 px target: the star's radio covers it,
 * the half radio stays for the keyboard and screen readers only, and where the finger lifts picks
 * the whole star or its half.
 */
export const radioPlace = {
  whole: "inset-x-0",
  start: "start-0 w-1/2 pointer-coarse:sr-only",
  end: "end-0 w-1/2 pointer-coarse:w-full",
} as const;

export interface RatingProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "defaultValue" | "children" | "color" | "dir"
  > {
  /** The score, from 0 (none) to `max`. Leave it out (or use `defaultValue`) for an uncontrolled rating. */
  value?: number;
  defaultValue?: number;
  /** Runs when the person picks a score, or clears it to 0. */
  onValueChange?: (value: number) => void;
  /** How many stars. 5 by default. */
  max?: number;
  /** Lets the score land on halves: the starting half of a star picks it less a half. */
  allowHalf?: boolean;
  /** Clicking the star that is already picked clears the score to 0. */
  clearable?: boolean;
  /** Shows the score as a picture that reads "Rated 4.5 out of 5"; it can't be changed or focused. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Star size: sm 16 px, md 20 px, lg 24 px. */
  size?: "sm" | "md" | "lg";
  /** Names the group. Shown above the stars unless the rating sits in a Field, which names it. */
  label?: string;
  /** The drawing for each star. `star` by default. */
  icon?: IconName;
  /** Submits the score with its form under this name. */
  name?: string;
  /** Inside a form, a score of 0 stops the submit and shows "Choose a rating". */
  required?: boolean;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

/** "1 star", "2.5 stars": how a score is said. */
export function starsLabel(value: number): string {
  return `${value} ${value === 1 ? "star" : "stars"}`;
}

/** The scores the radios stand for, lowest first: every star, or every half with allowHalf. */
export function ratingSteps(max: number, allowHalf: boolean): number[] {
  const step = allowHalf ? 0.5 : 1;
  const steps: number[] = [];
  for (let value = step; value <= max; value += step) steps.push(value);
  return steps;
}

/** How full a star shows for a score: none, its starting half or all of it. */
export function starFill(star: number, shown: number): "none" | "half" | "full" {
  if (shown >= star) return "full";
  if (shown >= star - 0.5) return "half";
  return "none";
}

/** A score kept between 0 and max, on whole stars or halves. */
function clampScore(value: number, max: number, allowHalf: boolean): number {
  const step = allowHalf ? 0.5 : 1;
  return Math.min(max, Math.max(0, Math.round(value / step) * step));
}

/** Whether the stars run right to left: the nearest dir, else the computed direction. */
function isRtl(element: Element): boolean {
  // The group itself may carry the primitive's own dir, so the page's is looked up above it.
  const group = element.closest("[data-slot=rating]") ?? element;
  const dir = group.parentElement?.closest("[dir]")?.getAttribute("dir");
  if (dir === "rtl" || dir === "ltr") return dir === "rtl";
  return getComputedStyle(element).direction === "rtl";
}

/** How long after a touch lifts its click may still arrive, in ms. */
const liftedClick = 800;

interface Hover {
  value: number;
  star: number;
  x: number;
  y: number;
}

/**
 * The state and handlers both primitives share: the score, the hover preview and the lift, the
 * keys (Right and Up raise, Left and Down lower, the other way round for Right and Left in RTL;
 * Home and End go to the ends), clearing, the drag on touch screens and the form value.
 */
export function useRating({
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  clearable = false,
  disabled = false,
  readOnly = false,
  required = false,
  stateHover,
  controlId,
}: {
  /** The id a Field gives the control, whose label then names the group. */
  controlId?: string;
  /** The states sheet's still hover: the score the pointer would preview, from data-state-hover. */
  stateHover?: string;
} & Pick<
  RatingProps,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "max"
  | "allowHalf"
  | "clearable"
  | "disabled"
  | "readOnly"
  | "required"
>) {
  // A read-only score shows halves too, such as an average of 4.5.
  const halves = allowHalf || readOnly;
  const [own, setOwn] = useState(() => clampScore(defaultValue, max, halves));
  const current = value === undefined ? own : clampScore(value, max, halves);
  const [pointer, setHover] = useState<Hover | null>(null);
  const still = Number(stateHover);
  const hover: Hover | null =
    pointer ?? (still > 0 ? { value: still, star: Math.ceil(still), x: 0, y: -2 } : null);
  const [missing, setMissing] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // A drag or tap on a touch screen picks the score where the finger lifts; the click that may
  // follow that lift, on whichever radio is under the finger, must not pick or clear again. Kept
  // as the time of the lift.
  const lifted = useRef(Number.NEGATIVE_INFINITY);
  const [spring, setSpring] = useState<CSSProperties>({});
  const id = useId();

  // The latest score, so a change the radio group reports for the same step (focus can select a
  // radio) isn't reported twice before the next render.
  const latest = useRef(current);
  latest.current = current;

  const choose = useCallback(
    (next: number) => {
      const score = clampScore(next, max, allowHalf);
      if (value === undefined) setOwn(score);
      if (score > 0) setMissing(false);
      if (score !== latest.current) {
        latest.current = score;
        onValueChange?.(score);
      }
    },
    [allowHalf, max, onValueChange, value],
  );

  // The lift settles with --spring-snappy: the spring is sampled into a linear() curve once the
  // stars are on screen, and kept as two custom properties the star's transition reads.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || readOnly || springReduced(root)) return;
    const { easing, duration } = springEasing(readSpring(root, "--spring-snappy", [500, 32]));
    setSpring({
      "--rating-spring": easing,
      "--rating-spring-time": `${duration}ms`,
    } as CSSProperties);
  }, [readOnly]);

  // The form's own check: with `required`, a score of 0 stops the submit and the message shows.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.setCustomValidity(required && current === 0 ? "Choose a rating" : "");
  }, [current, required]);

  const interactive = !disabled && !readOnly;

  // The page's direction, for a primitive that writes its own dir on the group: without it a
  // group inside right-to-left text would draw its stars left to right.
  const [dir, setDir] = useState<"ltr" | "rtl" | undefined>(undefined);
  // Inside a Field the label points at the group with `for`, which names only form controls, so
  // the group is named by that label's id instead.
  const [fieldLabel, setFieldLabel] = useState<string | undefined>(undefined);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    setDir(isRtl(root) ? "rtl" : "ltr");
    if (!controlId) return;
    const find = () => {
      const label = root.ownerDocument.querySelector<HTMLElement>(
        `label[for="${CSS.escape(controlId)}"]`,
      );
      if (!label) return false;
      if (!label.id) label.id = `${controlId}-label`;
      setFieldLabel(label.id);
      return true;
    };
    // A Field may point its label at the control only once it has mounted.
    if (find()) return;
    const frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [controlId]);

  /** The score a pointer at x over a star picks: the star, or less a half on its starting half. */
  const scoreAt = (event: PointerEvent<HTMLElement>): Hover | null => {
    const star = (event.target as Element).closest<HTMLElement>("[data-slot=rating-star]");
    if (!star || !rootRef.current?.contains(star)) return null;
    const index = Number(star.dataset.star);
    const box = star.getBoundingClientRect();
    const rtl = isRtl(star);
    const along = rtl ? box.right - event.clientX : event.clientX - box.left;
    const half = allowHalf && along < box.width / 2;
    // The lift points from the star's centre to the pointer, 2 px long; straight up at the centre.
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const length = Math.hypot(dx, dy);
    return {
      value: half ? index - 0.5 : index,
      star: index,
      x: length < 1 ? 0 : (dx / length) * 2,
      y: length < 1 ? -2 : (dy / length) * 2,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const next = scoreAt(event);
    if (!next) return;
    setHover((last) =>
      last &&
      last.value === next.value &&
      last.star === next.star &&
      Math.abs(last.x - next.x) < 0.25 &&
      Math.abs(last.y - next.y) < 0.25
        ? last
        : next,
    );
  };

  const onPointerLeave = () => setHover(null);

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || event.pointerType !== "touch") return;
    // A drag across the stars picks the score under the finger when it lifts.
    const next = scoreAt(event) ?? hover;
    setHover(null);
    if (!next) return;
    lifted.current = event.timeStamp;
    choose(next.value);
  };

  // A drag that leaves a star's box gets the pointer back on the group, so the score follows the
  // finger across the stars.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || event.pointerType !== "touch") return;
    const target = event.target as Element;
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
  };

  const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const step = allowHalf ? 0.5 : 1;
    const rtl = isRtl(event.currentTarget);
    const keys: Record<string, number> = {
      ArrowUp: current + step,
      ArrowDown: current - step,
      ArrowRight: rtl ? current - step : current + step,
      ArrowLeft: rtl ? current + step : current - step,
      Home: step,
      End: max,
    };
    if (!(event.key in keys)) return;
    // The keys change the score by a step, so the radio group's own arrow handling stays out.
    event.preventDefault();
    event.stopPropagation();
    const next = clampScore(Math.max(step, keys[event.key] ?? step), max, allowHalf);
    // Focus follows the score, as it does in any radio group.
    event.currentTarget.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus();
    choose(next);
  };

  /** Clicking the radio that is already picked clears the score, with clearable. */
  const onRadioClick = (score: number) => (event: MouseEvent<HTMLElement>) => {
    if (!interactive) return;
    // The click a touch sends after the lift: the lift has picked the score already.
    if (event.detail > 0 && event.timeStamp - lifted.current < liftedClick) {
      event.preventDefault();
      return;
    }
    if (clearable && score === current) {
      event.preventDefault();
      choose(0);
    }
  };

  const onInvalid = (event: FormEvent<HTMLInputElement>) => {
    event.preventDefault();
    setMissing(true);
    rootRef.current?.querySelector<HTMLElement>("[data-value]")?.focus();
  };

  return {
    current,
    dir,
    fieldLabel,
    shown: hover && interactive ? hover.value : current,
    hover: interactive ? hover : null,
    missing,
    spring,
    rootRef,
    inputRef,
    choose,
    ids: { label: `${id}-label`, none: `${id}-none`, error: `${id}-error` },
    handlers: interactive
      ? { onPointerMove, onPointerLeave, onPointerUp, onPointerDown, onKeyDownCapture }
      : {},
    onRadioClick,
    onInvalid,
  };
}

/** The lift of one star: toward the pointer while it rests on that star, else none. */
export function liftStyle(hover: Hover | null, star: number): CSSProperties | undefined {
  if (!hover || hover.star !== star) return undefined;
  return {
    "--rating-lift-x": `${hover.x.toFixed(2)}px`,
    "--rating-lift-y": `${hover.y.toFixed(2)}px`,
  } as CSSProperties;
}
