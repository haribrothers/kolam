"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken, tokenMs } from "../../system/spring-curve";
import { Icon } from "../icon";
import { KolamCheck } from "../kolam-check";
import { KolamSpinner } from "../kolam-spinner";
import { slideToConfirmPresets } from "./presets";
import {
  type SlideToConfirmProps,
  slideSizes,
  slideToConfirmKeyframes,
  slideToConfirmStyles,
} from "./styles";

type Phase = "idle" | "dragging" | "working" | "done" | "error";
type Point = { x: number; y: number };

/** The gap between the track's edge and the handle, in px. */
const inset = 4;
/** Past this share of the travel the track gets heavier with `resistance`. */
const knee = 0.55;

/** The theme's own text colour for each named surface, made to read on it. */
const pairs: Record<string, string> = {
  muted: "foreground",
  primary: "primary-foreground",
  danger: "danger-foreground",
  accent: "accent-foreground",
  foreground: "background",
  "accent-subtle": "accent-text",
  "success-subtle": "success-text",
  "danger-subtle": "danger-text",
};
/** The CSS value of a colour prop: a surface or theme token by name, or any CSS colour. */
const paint = (color: string) =>
  color in pairs || color === "success" ? `var(--${color})` : tokenColor(color);

/**
 * The text colour that reads on a surface: the theme's pair for a named one. Any other colour is
 * taken as a quiet track (the page's text reads on it) or a bold handle (the page's background does).
 */
const inkOn = (color: string, quiet = false) =>
  `var(--${pairs[color] ?? (quiet ? "foreground" : "background")})`;

/**
 * A button for a deliberate action. In the slide style the handle is dragged to the end of its
 * track (or Enter pressed, Space held, the arrow keys used); in the sling style it is pulled back
 * and let go. While `onConfirm` runs the handle shows Kolam's spinner, then the kolam check draws
 * with the done label, or the error label shows and the handle comes back to try again.
 */
export function SlideToConfirm(props: SlideToConfirmProps) {
  const {
    onConfirm,
    label = "Slide to pay",
    doneLabel = "Paid",
    errorLabel = "Payment didn't go through",
    icon = "arrow",
    style = "slide",
    size = "md",
    width = 320,
    radius = "pill",
    customRadius = 14,
    labelEffect = "fade",
    trackColor = "muted",
    handleColor = "primary",
    successColor = "success",
    dangerColor = "danger",
    threshold = 85,
    returnBounce = 0.35,
    snapSpeed = "base",
    resistance = 0.2,
    landingDip = 0.04,
    hold = 2400,
    armAt = 56,
    maxPull = 110,
    recoil = 0.8,
    axis = "any",
    burst = "pulli",
    burstCount = 10,
    tapSends = false,
    className,
    ...rest
  } = withPreset(props, slideToConfirmPresets);
  const sling = style === "sling";
  const root = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const handle = useRef<HTMLButtonElement | null>(null);
  const trail = useRef<HTMLSpanElement | null>(null);
  const words = useRef<HTMLSpanElement | null>(null);
  const tether = useRef<SVGGElement | null>(null);
  const pieces = useRef<HTMLSpanElement | null>(null);
  const hint = useId();
  const still = useStill(root);
  const [phase, setPhase] = useState<Phase>("idle");
  const [said, say] = useState("");
  const [armed, setArmed] = useState(false);
  const at = useRef<Point>({ x: 0, y: 0 });
  // Where the handle is headed, so key presses in quick succession add up.
  const aim = useRef<Point>({ x: 0, y: 0 });
  const stop = useRef<() => void>(() => {});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ id: number; x: number; y: number; from: Point; far: number }>(undefined);
  const space = useRef(false);
  const fromKey = useRef(false);
  const sizes = slideSizes[size] ?? slideSizes.md;

  const rtl = () => !!root.current && getComputedStyle(root.current).direction === "rtl";
  const travel = () => Math.max(1, (track.current?.clientWidth ?? 0) - inset * 2 - sizes.handle);
  const ms = (token: string, fallback: number) =>
    still ? 0 : tokenMs(root.current, token, fallback);
  const armDistance = Math.min(armAt, maxPull * 0.9);

  /** Puts the handle at `point` (a share of the track, or a pull in px) and moves what follows it. */
  const place = (point: Point) => {
    at.current = point;
    const node = handle.current;
    if (sling) {
      if (node) node.style.transform = `translate(${point.x}px,${point.y}px)`;
      // The tether's knots sit evenly between the anchor and the pad.
      tether.current?.querySelectorAll("circle").forEach((knot, index) => {
        knot.setAttribute("cx", `${(point.x * (index + 1)) / 4}`);
        knot.setAttribute("cy", `${(point.y * (index + 1)) / 4}`);
      });
      return;
    }
    const x = point.x * travel();
    const sign = rtl() ? -1 : 1;
    if (node) node.style.transform = `translateX(${sign * x}px)`;
    if (trail.current) trail.current.style.width = `${x + sizes.handle + inset * 2}px`;
    const text = words.current;
    if (!text) return;
    const cut = `${x + sizes.handle + inset}px`;
    text.style.clipPath =
      labelEffect === "wipe" ? (sign > 0 ? `inset(0 0 0 ${cut})` : `inset(0 ${cut} 0 0)`) : "";
    text.style.opacity = labelEffect === "wipe" ? "" : `${1 - point.x * 1.8}`;
  };

  /** Puts the handle at `point` and makes that where it is headed. */
  const put = (point: Point) => {
    aim.current = point;
    place(point);
  };

  /**
   * Moves the handle to `to`: on a spring from the motion tokens with `bounce`, or over `time` ms
   * easing out. Frame by frame, so a drag can pick it up anywhere.
   */
  const move = (
    to: Point,
    { bounce, time = 0 }: { bounce?: number; time?: number },
    done?: () => void,
  ) => {
    stop.current();
    aim.current = to;
    const from = at.current;
    const [stiffness] = readSpringToken(root.current, "--spring-snappy");
    const damping = 2 * Math.max(0.12, 1 - 0.88 * (bounce ?? 0)) * Math.sqrt(stiffness);
    let t = 0;
    let speed = 0;
    let last = performance.now();
    const start = last;
    let frame = 0;
    // Timed by the clock, not the frame's own time, which can come from before the move began.
    const step = () => {
      const now = performance.now();
      let left = Math.min(64, now - last) / 1000;
      last = now;
      if (bounce === undefined) t = 1 - (1 - Math.min(1, (now - start) / time)) ** 3;
      else
        while (left > 0) {
          const dt = Math.min(left, 1 / 240);
          speed += (stiffness * (1 - t) - damping * speed) * dt;
          t += speed * dt;
          left -= dt;
        }
      const rest =
        bounce === undefined ? t >= 1 : Math.abs(1 - t) < 0.002 && Math.abs(speed) < 0.02;
      place(rest ? to : { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      if (rest) return done?.();
      frame = requestAnimationFrame(step);
    };
    if (still || (bounce === undefined && time <= 0)) {
      place(to);
      done?.();
      stop.current = () => {};
      return;
    }
    frame = requestAnimationFrame(step);
    stop.current = () => cancelAnimationFrame(frame);
  };

  const later = (time: number, run: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, time);
  };
  const back = () => {
    setArmed(false);
    move({ x: 0, y: 0 }, { bounce: returnBounce });
  };
  const reset = () => {
    stop.current();
    clearTimeout(timer.current);
    setPhase("idle");
    setArmed(false);
    say("");
    put({ x: 0, y: 0 });
  };

  /** Throws pulli dots or petals out from the pad, the way it flies. */
  const throwPieces = (angle: number) => {
    const layer = pieces.current;
    if (still || burst === "none" || !layer?.animate) return;
    const petal = burst === "petals";
    const count = burstCount;
    for (let index = 0; index < count; index++) {
      const turn = petal
        ? (index / count) * Math.PI * 2
        : angle + Math.PI + ((index + 0.5) / count - 0.5) * 5;
      const reach = sizes.pad / 2 + 26 + (index % 3) * 10;
      const piece = document.createElement("span");
      piece.className = petal
        ? "absolute start-1/2 top-1/2 -ms-2 -mt-1 h-1.5 w-3.5 rounded-full"
        : "absolute start-1/2 top-1/2 -ms-1 -mt-1 size-2 rounded-full";
      piece.style.background = paint(handleColor);
      layer.append(piece);
      const x = Math.cos(turn) * reach;
      const y = Math.sin(turn) * reach;
      const spin = `rotate(${turn}rad)`;
      piece
        .animate(
          [
            { transform: `translate(0,0) ${spin} scale(0.3)` },
            {
              transform: `translate(${x * 0.8}px,${y * 0.8}px) ${spin} scale(1)`,
              opacity: 1,
              offset: 0.6,
            },
            { transform: `translate(${x}px,${y}px) ${spin} scale(0.6)`, opacity: 0 },
          ],
          { duration: ms("--duration-slower", 480) + (index % 4) * 40, easing: "ease-out" },
        )
        .finished.finally(() => piece.remove())
        .catch(() => {});
    }
  };

  /** Lands at the end (or lets the sling fly), runs `onConfirm` and shows how it went. */
  const confirm = (pull?: Point) => {
    setArmed(false);
    if (sling) {
      const from = pull && Math.hypot(pull.x, pull.y) > 0 ? pull : restPull();
      place(from);
      const recoilBy = -recoil;
      move(
        { x: from.x * recoilBy, y: from.y * recoilBy },
        { time: ms("--duration-base", 200) },
        () => move({ x: 0, y: 0 }, { bounce: Math.max(0.2, returnBounce) }),
      );
      throwPieces(Math.atan2(-from.y, -from.x));
    } else {
      const token = {
        quick: "--duration-fast",
        base: "--duration-slow",
        slow: "--duration-slower",
      }[snapSpeed];
      move({ x: 1, y: 0 }, { time: ms(token, 320) });
    }
    clearTimeout(timer.current);
    setPhase("working");
    say("Working");
    Promise.resolve()
      .then(onConfirm)
      .then(
        () => {
          setPhase("done");
          say(doneLabel);
          const dip = landingDip;
          const target = sling ? handle.current : track.current;
          if (!still && dip > 0)
            target?.animate?.([{}, { scale: `${1 - dip} ${1 - dip * 1.6}` }, {}], {
              duration: tokenMs(root.current, "--duration-slower", 480),
              easing: "ease-out",
            });
          if (hold > 0) later(hold, reset);
        },
        () => {
          setPhase("error");
          say(errorLabel);
          back();
        },
      );
  };

  /** A keyboard pull: straight back from where the pad points at rest, just past arming. */
  const restPull = (): Point => {
    const distance = Math.min(maxPull, armAt * 1.15);
    return axis === "horizontal"
      ? { x: rtl() ? distance : -distance, y: 0 }
      : { x: 0, y: distance };
  };
  /** A sling pull to `point`: kept to its axis, softer near the longest pull, armed past `armAt`. */
  const pull = (point: Point) => {
    const x = axis === "vertical" ? 0 : point.x;
    const y = axis === "horizontal" ? 0 : point.y;
    const raw = Math.hypot(x, y);
    const distance = raw && maxPull * Math.tanh(raw / maxPull);
    put(raw ? { x: (x / raw) * distance, y: (y / raw) * distance } : { x: 0, y: 0 });
    setArmed(distance >= armDistance);
  };

  // A change to the settings puts the handle back at the start.
  const key = [style, size, width, radius, customRadius, labelEffect, axis].join();
  useLayoutEffect(reset, [key]);
  useEffect(
    () => () => {
      stop.current();
      clearTimeout(timer.current);
    },
    [],
  );

  const busy = phase === "working" || phase === "done";
  const endDrag = (cancelled: boolean) => {
    const current = drag.current;
    if (!current) return;
    drag.current = undefined;
    setPhase((now) => (now === "dragging" ? "idle" : now));
    if (cancelled) return back();
    if (sling) {
      if (current.far < 6) return tapSends ? confirm() : back();
      const { x, y } = at.current;
      return Math.hypot(x, y) >= armDistance ? confirm({ x, y }) : back();
    }
    if (at.current.x >= threshold / 100) confirm();
    else back();
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy || drag.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    stop.current();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: at.current,
      far: 0,
    };
    setPhase("dragging");
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    current.far = Math.max(current.far, Math.hypot(dx, dy));
    if (sling) return pull({ x: current.from.x + dx, y: current.from.y + dy });
    const share = current.from.x + (dx * (rtl() ? -1 : 1)) / travel();
    const heavy = share <= knee ? Math.max(0, share) : knee + (share - knee) / (1 + resistance);
    put({ x: Math.min(1, heavy), y: 0 });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (busy) return;
    const { key: pressed } = event;
    const forward = rtl() ? "ArrowLeft" : "ArrowRight";
    // An arrow key pulls a sling 16 px its way, or moves the handle a tenth of the track.
    const way = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].indexOf(pressed);
    if (pressed === "Escape") {
      // Escape returns the handle and cancels a pull, a drag or a held Space.
      event.preventDefault();
      space.current = false;
      if (drag.current) endDrag(true);
      else back();
      return;
    }
    if (pressed === "Enter") {
      event.preventDefault();
      fromKey.current = true;
      if (!event.repeat) confirm(sling ? { ...at.current } : undefined);
      return;
    }
    if (pressed === " ") {
      event.preventDefault();
      fromKey.current = true;
      if (event.repeat || space.current) return;
      space.current = true;
      // Holding Space carries the handle to the end (or draws the sling back) over --duration-tick.
      const tick = ms("--duration-tick", 600);
      if (sling) {
        const target = restPull();
        move(target, { time: tick }, () => pull(target));
      } else
        move({ x: 1, y: 0 }, { time: tick * (1 - at.current.x) }, () => {
          if (!space.current) return;
          space.current = false;
          confirm();
        });
      return;
    }
    if (sling && way >= 0) {
      event.preventDefault();
      stop.current();
      const by = way > 1 ? 16 : -16;
      return pull({ x: at.current.x + (way % 2 ? 0 : by), y: at.current.y + (way % 2 ? by : 0) });
    }
    if (!sling && (way >= 0 || pressed === "Home" || pressed === "End")) {
      event.preventDefault();
      const to =
        pressed === "Home"
          ? 0
          : pressed === "End"
            ? 1
            : aim.current.x + (pressed === forward || pressed === "ArrowUp" ? 0.1 : -0.1);
      const share = Math.min(1, Math.max(0, to));
      if (share >= 1) return confirm();
      move({ x: share, y: 0 }, { time: ms("--duration-fast", 120) });
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " ") return;
    fromKey.current = true;
    if (!space.current) return;
    space.current = false;
    if (sling && Math.hypot(at.current.x, at.current.y) > 0) confirm({ ...at.current });
    else back();
  };
  // A click with no pointer and no key this control handled comes from assistive technology.
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    const keyed = fromKey.current;
    fromKey.current = false;
    if (event.detail === 0 && !keyed && !busy) confirm();
  };

  const styles = slideToConfirmStyles();
  const done = phase === "done";
  const error = phase === "error";
  const corners =
    radius === "custom" ? `${customRadius}px` : radius === "none" ? "0" : `var(--radius-${radius})`;
  const onTrack = sling ? "var(--foreground)" : inkOn(trackColor, true);
  const onHandle = inkOn(handleColor);
  const onSuccess = inkOn(successColor);
  // The danger colour's text tone where the theme has one, so the error reads on the track.
  const errorInk = dangerColor === "danger" ? "var(--danger-text)" : paint(dangerColor);
  // The marks come from the project's icons; the kolam dot is a drawing of its own.
  const mark = (name: string, extra = "") => {
    const className = `${styles.icon()} ${extra}`;
    if (name === "dot")
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
          <circle cx={12} cy={12} r={2.6} className="fill-current" />
          <circle cx={12} cy={12} r={7.5} />
        </svg>
      );
    if (name === "chevrons")
      return (
        <span className={`flex -space-x-3.5 ${extra}`}>
          <Icon name="chevron-right" className={className} />
          <Icon name="chevron-right" className={className} />
        </span>
      );
    const named = { arrow: "arrow-right", alert: "alert-circle" } as const;
    return name in named ? (
      <Icon name={named[name as keyof typeof named]} className={className} />
    ) : null;
  };
  const art = (fill: 24 | 40) =>
    phase === "working" ? (
      <span aria-hidden="true" className={styles.fade()} key="working">
        <KolamSpinner size={fill} delay={0} color="currentColor" />
      </span>
    ) : done && sling ? (
      <span aria-hidden="true" className={styles.fade()} key="done">
        <KolamCheck size={fill} className="[&_path]:stroke-current" />
      </span>
    ) : (
      <span
        className="flex"
        style={sling ? { rotate: axis === "horizontal" ? "" : "-90deg" } : undefined}
      >
        {mark(icon, "rtl:-scale-x-100")}
      </span>
    );
  const button = (
    <button
      ref={handle}
      type="button"
      aria-label={label}
      aria-describedby={hint}
      aria-disabled={busy || undefined}
      aria-busy={phase === "working" || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => endDrag(false)}
      onPointerCancel={() => endDrag(true)}
      onLostPointerCapture={() => endDrag(false)}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onClick={onClick}
      data-slot="slide-to-confirm-handle"
      className={styles.handle({ className: sling ? "inset-0" : "start-0" })}
      style={
        sling
          ? {
              borderRadius: radius === "pill" ? "var(--radius-full)" : corners,
              backgroundColor: paint(done ? successColor : handleColor),
              color: done ? onSuccess : onHandle,
            }
          : {
              top: inset,
              insetInlineStart: inset,
              width: sizes.handle,
              height: sizes.handle,
              borderRadius: radius === "none" ? "0" : `max(0px, calc(${corners} - ${inset}px))`,
              backgroundColor: paint(handleColor),
              color: onHandle,
            }
      }
    >
      {art(!sling || sizes.pad < 80 ? 24 : 40)}
    </button>
  );

  // The gradient only belongs while it is clipped to the letters; on its own it paints a solid block.
  const shimmering = labelEffect === "shimmer" && !still && phase === "idle";

  return (
    <div
      {...rest}
      ref={root}
      data-slot="slide-to-confirm"
      data-still={still ? "" : undefined}
      data-phase={phase}
      data-style={style}
      className={styles.root({ className })}
      style={sling ? undefined : { maxWidth: width }}
    >
      <style href="slide-to-confirm" precedence="kolam">
        {slideToConfirmKeyframes}
      </style>
      <span id={hint} className="sr-only">
        Press Enter to confirm, or hold Space
        {sling
          ? " and let go. You can also pull the handle back and let go."
          : ". You can also drag the handle to the end."}
      </span>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {said}
      </span>
      {sling ? (
        <>
          <div className="relative" style={{ width: sizes.pad, height: sizes.pad }}>
            {/* The anchor the pad is pulled from, with a tether of pulli dots out to the pad. */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute start-1/2 top-1/2 size-px overflow-visible"
              style={{ color: paint(handleColor) }}
            >
              <circle
                r={sizes.pad / 2 + 6}
                className="fill-none stroke-current transition-opacity duration-(--duration-fast)"
                strokeWidth={armed ? 2.5 : 1.5}
                strokeDasharray={armed ? undefined : "2 6"}
                strokeLinecap="round"
                opacity={phase === "dragging" || armed ? 0.9 : 0.45}
              />
              <g ref={tether} className="fill-current">
                {[0, 1, 2].map((knot) => (
                  <circle key={knot} r={armed ? 3 : 2} />
                ))}
              </g>
            </svg>
            <span
              ref={pieces}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            />
            {button}
          </div>
          <p
            aria-hidden="true"
            key={`${phase}${armed}`}
            className={styles.caption({ className: styles.fade() })}
            style={{ color: error ? errorInk : onTrack }}
          >
            {error ? mark("alert", "size-5") : null}
            {error ? errorLabel : done ? doneLabel : armed ? "Let go" : label}
          </p>
        </>
      ) : (
        <div
          ref={track}
          className={styles.track()}
          style={
            {
              height: sizes.height,
              borderRadius: corners,
              backgroundColor: paint(done ? successColor : trackColor),
              "--k-danger": paint(dangerColor),
            } as CSSProperties
          }
        >
          {error ? <span aria-hidden="true" className={styles.ring()} /> : null}
          {done ? (
            <span
              aria-hidden="true"
              className={styles.label({ className: `ps-4 ${styles.fade()}` })}
              style={{ color: onSuccess }}
            >
              <KolamCheck size={24} className="[&_path]:stroke-current" />
              <span className="truncate">{doneLabel}</span>
            </span>
          ) : (
            <>
              <span
                ref={trail}
                aria-hidden="true"
                className={styles.trail()}
                style={{
                  width: sizes.handle + inset * 2,
                  backgroundColor: `color-mix(in oklab, ${paint(handleColor)} 18%, transparent)`,
                }}
              />
              <span
                ref={words}
                aria-hidden="true"
                className={styles.label()}
                style={{
                  paddingInlineStart: sizes.handle + inset * 2 + 4,
                  color: error ? errorInk : onTrack,
                }}
              >
                <span
                  key={error ? "error" : "label"}
                  className={styles.fade({
                    className: shimmering
                      ? "bg-[length:250%_100%] bg-clip-text text-transparent animate-[slide-confirm-shimmer_var(--duration-loop)_linear_infinite]"
                      : "",
                  })}
                  style={
                    shimmering
                      ? {
                          backgroundImage: `linear-gradient(100deg,${onTrack} 35%,color-mix(in oklab,${onTrack} 55%,${paint(trackColor)}) 50%,${onTrack} 65%)`,
                        }
                      : undefined
                  }
                >
                  {error ? mark("alert", "size-5") : null}
                  <span className="truncate">{error ? errorLabel : label}</span>
                </span>
              </span>
              {button}
            </>
          )}
        </div>
      )}
    </div>
  );
}
