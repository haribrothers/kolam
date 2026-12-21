"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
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
import { readSpringToken } from "../../system/spring-curve";
import { dialPresets } from "./presets";
import { type DialProps, dialStyles } from "./styles";

/** The dial turns through 270°, from 135° left of the top to 135° right of it. */
const sweep = 270;
const start = -135;
/** A point on a circle round the middle of the 100 × 100 drawing, at an angle from the top. */
const at = (radius: number, angle: number) => {
  const turn = (angle * Math.PI) / 180;
  return `${(50 + radius * Math.sin(turn)).toFixed(2)} ${(50 - radius * Math.cos(turn)).toFixed(2)}`;
};
const arc = `M${at(46, start)}A46 46 0 1 1 ${at(46, start + sweep)}`;
const tickCount = 28;

/**
 * A round knob to turn for a value. Drag it round, or use the arrow keys (Page Up and Page Down
 * for ten steps, Home and End for the ends), and the readout shows the value; with `trail` an arc
 * in the accent fills behind the knob. It is a slider with the readout as its value text. With
 * reduced motion the knob jumps to its value instead of springing there.
 */
export function Dial(props: DialProps) {
  const {
    min = 0,
    max = 100,
    step = 1,
    value,
    defaultValue,
    onValueChange,
    label = "Volume",
    trail = false,
    unit = "",
    color = "accent",
    size = "md",
    ticks = true,
    disabled = false,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, dialPresets);
  const span = Math.max(step, max - min);
  const snap = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    return Math.min(max, Math.max(min, Number(stepped.toFixed(6))));
  };
  const [own, setOwn] = useState(() => snap(value ?? defaultValue ?? min));
  const current = value !== undefined ? snap(value) : own;
  const face = useRef<HTMLDivElement | null>(null);
  const knob = useRef<HTMLSpanElement | null>(null);
  const lit = useRef<SVGPathElement | null>(null);
  const marks = useRef<SVGGElement | null>(null);
  const still = useStill(face);
  const nameId = useId();
  // What the drawing shows, as a share of the sweep: it springs after the value.
  const shown = useRef((current - min) / span);
  const speed = useRef(0);
  const frame = useRef(0);

  const draw = (share: number) => {
    const angle = start + share * sweep;
    if (knob.current) knob.current.style.transform = `rotate(${angle}deg)`;
    if (lit.current) lit.current.style.strokeDashoffset = String(1 - share);
    marks.current?.querySelectorAll("line").forEach((line, index) => {
      line.toggleAttribute("data-on", index / (tickCount - 1) <= share + 0.0001);
    });
  };

  const springTo = (target: number) => {
    cancelAnimationFrame(frame.current);
    if (still || typeof requestAnimationFrame !== "function") {
      shown.current = target;
      speed.current = 0;
      return draw(target);
    }
    const [stiffness, damping] = readSpringToken(face.current, "--spring-snappy");
    let last = performance.now();
    const run = (now: number) => {
      let left = Math.min(0.064, (now - last) / 1000);
      last = now;
      while (left > 0) {
        const dt = Math.min(left, 1 / 240);
        speed.current += (-stiffness * (shown.current - target) - damping * speed.current) * dt;
        shown.current += speed.current * dt;
        left -= dt;
      }
      const done = Math.abs(shown.current - target) < 0.0005 && Math.abs(speed.current) < 0.01;
      if (done) shown.current = target;
      draw(shown.current);
      if (!done) frame.current = requestAnimationFrame(run);
    };
    frame.current = requestAnimationFrame(run);
  };

  const dragging = useRef<{ id: number; angle: number; turned: number } | undefined>(undefined);
  // The drawing follows the value: on the spring from the keyboard, at once under a drag.
  useLayoutEffect(() => {
    const target = (current - min) / span;
    if (dragging.current) {
      cancelAnimationFrame(frame.current);
      shown.current = target;
      draw(target);
    } else springTo(target);
  }, [current, min, span, ticks, trail]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const set = (next: number) => {
    const fitted = snap(next);
    if (fitted === current) return;
    if (value === undefined) setOwn(fitted);
    onValueChange?.(fitted);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const keys: Record<string, number> = {
      ArrowUp: current + step,
      ArrowDown: current - step,
      ArrowRight: current + (rtl ? -step : step),
      ArrowLeft: current + (rtl ? step : -step),
      PageUp: current + step * 10,
      PageDown: current - step * 10,
      Home: min,
      End: max,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };

  /** The pointer's angle round the dial's middle, from the top, clockwise, in degrees. */
  const angleOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(x, -y) * 180) / Math.PI;
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    dragging.current = {
      id: event.pointerId,
      angle: angleOf(event),
      turned: start + ((current - min) / span) * sweep,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragging.current;
    if (!drag || drag.id !== event.pointerId) return;
    const angle = angleOf(event);
    // The turn since the last move, the short way round, so crossing the bottom never jumps.
    const turn = ((angle - drag.angle + 540) % 360) - 180;
    drag.angle = angle;
    drag.turned = Math.min(start + sweep, Math.max(start, drag.turned + turn));
    set(min + ((drag.turned - start) / sweep) * span);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current?.id === event.pointerId) dragging.current = undefined;
  };

  const readout = `${Number(current.toFixed(4))}${unit}`;
  const styles = dialStyles({ size });
  return (
    <div
      {...rest}
      ref={ref}
      data-slot="dial"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--k-trail": tokenColor(color), ...style } as CSSProperties}
    >
      <div
        ref={face}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={nameId}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-valuetext={readout}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        className={styles.face()}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true" className={styles.art()}>
          {ticks ? (
            <g ref={marks}>
              {Array.from({ length: tickCount }, (_, index) => {
                const angle = start + (index / (tickCount - 1)) * sweep;
                const [x1, y1] = at(34, angle).split(" ");
                const [x2, y2] = at(index % 3 === 0 ? 39.5 : 37.5, angle).split(" ");
                return (
                  <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2} className={styles.tick()} />
                );
              })}
            </g>
          ) : null}
          <path d={arc} className={styles.track()} />
          {trail ? (
            <path
              ref={lit}
              d={arc}
              pathLength={1}
              strokeDasharray="1 1"
              className={styles.trail()}
            />
          ) : null}
        </svg>
        <span ref={knob} aria-hidden="true" className={styles.knob()}>
          <span className={styles.pointer()} />
        </span>
      </div>
      <span className={styles.readout()} aria-hidden="true" data-testid="dial-readout">
        {readout}
      </span>
      <span id={nameId} className={styles.name()}>
        {label}
      </span>
    </div>
  );
}
