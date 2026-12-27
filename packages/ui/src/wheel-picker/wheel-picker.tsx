"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type WheelEvent,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken } from "../../system/spring-curve";
import { wheelPickerPresets } from "./presets";
import { type WheelPickerOption, type WheelPickerProps, wheelPickerStyles } from "./styles";

const keyOf = (option: WheelPickerOption) => (typeof option === "string" ? option : option.value);
const labelOf = (option: WheelPickerOption) => (typeof option === "string" ? option : option.label);

/** How long a scroll must pause before the wheel settles, in ms. */
const settleAfter = 90;
/** How far a flick carries on, in seconds of its speed. */
const carry = 0.22;

/**
 * A wheel of options that turns in 3D and snaps to the nearest one, which is highlighted in the
 * middle row. Scroll it, drag it or flick it; Up and Down move one option, Page Up and Page Down
 * five, Home and End go to the ends, and a letter jumps to the next option starting with it. It
 * is a listbox with the chosen option selected. With reduced motion it jumps to its new option.
 */
export function WheelPicker(props: WheelPickerProps) {
  const {
    options,
    value,
    defaultValue,
    onValueChange,
    label = "Choose",
    visible: asked = 5,
    loop = false,
    highlight = "band",
    disabled = false,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, wheelPickerPresets);
  const count = options.length;
  const visible = Math.round(Math.min(9, Math.max(3, asked)));
  const id = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(root);

  const indexOf = (wanted: string | undefined) =>
    Math.max(
      0,
      options.findIndex((option) => keyOf(option) === wanted),
    );
  const [own, setOwn] = useState(() => indexOf(value ?? defaultValue));
  const chosen = value !== undefined ? indexOf(value) : own;
  // Where the wheel is, in rows (a fraction while it turns), and how fast it is turning.
  const at = useRef(chosen);
  const speed = useRef(0);
  const frame = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ chosen, loop, count, still, onValueChange, options, value });
  latest.current = { chosen, loop, count, still, onValueChange, options, value };

  /** Each row's angle round the wheel, its depth and how much of it shows, for position `at`. */
  const place = useCallback(() => {
    const step = 180 / (visible + 1);
    const half = visible / 2 + 0.5;
    const row = root.current ? rows.current[0]?.offsetHeight || 36 : 36;
    const radius = row / (2 * Math.sin((step * Math.PI) / 360));
    rows.current.forEach((node, index) => {
      if (!node) return;
      let offset = index - at.current;
      if (latest.current.loop)
        offset = ((((offset + count / 2) % count) + count) % count) - count / 2;
      // Rows round the back of the wheel aren't drawn, but stay options for screen readers.
      if (Math.abs(offset) > half + 0.5) {
        node.style.opacity = "0";
        node.style.transform = "rotateX(90deg)";
        return;
      }
      node.style.transform = `rotateX(${-offset * step}deg) translateZ(${radius}px)`;
      node.style.opacity = String(Math.max(0.15, Math.cos((offset * step * Math.PI) / 180)));
    });
    const drum = rows.current[0]?.parentElement;
    if (drum) drum.style.transform = `translateZ(${-radius}px)`;
  }, [visible, count]);

  /** Keeps a position on the wheel: round it on a loop, between the ends otherwise. */
  const wrap = (index: number) => {
    const { loop: round, count: total } = latest.current;
    if (round) return ((Math.round(index) % total) + total) % total;
    return Math.min(total - 1, Math.max(0, Math.round(index)));
  };

  /** Chooses an option: tells the caller, and keeps it when the wheel is its own. */
  const choose = useCallback((index: number) => {
    const {
      chosen: before,
      options: list,
      onValueChange: tell,
      value: controlled,
    } = latest.current;
    if (index !== before) {
      if (controlled === undefined) setOwn(index);
      const option = list[index];
      if (option !== undefined) tell?.(keyOf(option));
    }
  }, []);

  const stop = () => cancelAnimationFrame(frame.current);

  /** Turns the wheel to `target` (in rows) on the snappy spring, from where it is and how fast. */
  const spinTo = useCallback(
    (target: number) => {
      stop();
      if (latest.current.still || typeof requestAnimationFrame !== "function") {
        at.current = target;
        speed.current = 0;
        place();
        return;
      }
      const [stiffness, damping] = readSpringToken(root.current, "--spring-snappy");
      let last = performance.now();
      const run = (now: number) => {
        let left = Math.min(0.064, (now - last) / 1000);
        last = now;
        while (left > 0) {
          const dt = Math.min(left, 1 / 240);
          speed.current += (-stiffness * (at.current - target) - damping * speed.current) * dt;
          at.current += speed.current * dt;
          left -= dt;
        }
        if (Math.abs(at.current - target) < 0.002 && Math.abs(speed.current) < 0.02) {
          at.current = target;
          speed.current = 0;
          place();
          return;
        }
        place();
        frame.current = requestAnimationFrame(run);
      };
      frame.current = requestAnimationFrame(run);
    },
    [place],
  );

  /** Settles on the nearest option to where the wheel is now, or where a flick would carry it. */
  const settle = useCallback(
    (fling = 0) => {
      const { loop: round, count: total } = latest.current;
      const aim = at.current + fling;
      const nearest = round ? Math.round(aim) : Math.min(total - 1, Math.max(0, Math.round(aim)));
      choose(wrap(nearest));
      spinTo(nearest);
    },
    [choose, spinTo],
  );

  // A new value from outside turns the wheel to it, the short way round on a loop.
  useLayoutEffect(() => {
    if (wrap(at.current) === chosen) return place();
    let target = chosen;
    if (latest.current.loop) {
      const turns = Math.round((at.current - chosen) / count);
      target = chosen + turns * count;
    }
    spinTo(target);
  }, [chosen, count, place, spinTo]);
  useLayoutEffect(() => place(), [place, loop, highlight]);
  useEffect(() => () => stop(), []);

  /** Chooses the option `index` rows from the first (beyond the ends on a loop) and turns to it. */
  const move = (index: number) => {
    if (count === 0) return;
    const next = loop ? index : Math.min(count - 1, Math.max(0, index));
    choose(wrap(next));
    // On a loop the wheel keeps turning the way it went, so it counts its turns.
    const turns = loop ? Math.round(at.current) - wrap(at.current) : 0;
    spinTo(turns + next);
  };

  // Typing a letter jumps to the next option that starts with it.
  const typed = useRef({ text: "", time: 0 });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const keys: Record<string, number> = {
      ArrowDown: chosen + 1,
      ArrowUp: chosen - 1,
      PageDown: chosen + 5,
      PageUp: chosen - 5,
      Home: 0,
      End: count - 1,
    };
    const next = keys[event.key];
    if (next !== undefined) {
      event.preventDefault();
      const ends = event.key === "Home" || event.key === "End";
      move(loop && !ends ? next : Math.min(count - 1, Math.max(0, next)));
      return;
    }
    if (event.key.length === 1 && /\S/.test(event.key) && !event.metaKey && !event.ctrlKey) {
      const now = Date.now();
      const text = now - typed.current.time < 700 ? typed.current.text + event.key : event.key;
      typed.current = { text: text.toLowerCase(), time: now };
      const from = text.length > 1 ? chosen : chosen + 1;
      for (let step = 0; step < count; step++) {
        const index = (from + step) % count;
        const option = options[index];
        if (option !== undefined && labelOf(option).toLowerCase().startsWith(typed.current.text)) {
          move(index);
          break;
        }
      }
    }
  };

  // Dragging turns the wheel under the pointer; letting go flicks it on with its speed.
  const drag = useRef<
    { id: number; y: number; from: number; time: number; moved: number } | undefined
  >(undefined);
  const rowHeight = () => rows.current[0]?.offsetHeight || 36;
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    stop();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      id: event.pointerId,
      y: event.clientY,
      from: at.current,
      time: performance.now(),
      moved: 0,
    };
    speed.current = 0;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const before = at.current;
    let next = current.from - (event.clientY - current.y) / rowHeight();
    // Past an end, the wheel gets heavy rather than stopping dead.
    if (!loop) {
      const over = next < 0 ? next : next > count - 1 ? next - (count - 1) : 0;
      if (over) next = next - over + over / (1 + Math.abs(over) * 2);
    }
    at.current = next;
    const now = performance.now();
    const dt = Math.max(1, now - current.time) / 1000;
    speed.current = speed.current * 0.6 + ((next - before) / dt) * 0.4;
    current.time = now;
    current.moved = Math.max(current.moved, Math.abs(event.clientY - current.y));
    place();
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = undefined;
    if (current.moved < 4) {
      // A tap: pick the row it landed on, counted from the middle.
      const box = event.currentTarget.getBoundingClientRect();
      const rows = Math.round((event.clientY - (box.top + box.height / 2)) / rowHeight());
      return move(chosen + rows);
    }
    settle(latest.current.still ? 0 : speed.current * carry);
  };

  // Scrolling turns it row by row; it settles once the scroll pauses.
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (disabled) return;
    stop();
    const unit = event.deltaMode === 1 ? 1 : rowHeight();
    let next = at.current + event.deltaY / unit;
    if (!loop) next = Math.min(count - 0.6, Math.max(-0.4, next));
    at.current = next;
    place();
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settle(), settleAfter);
  };
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // The wheel takes its scroll, so the page doesn't scroll under it.
  useEffect(() => {
    const node = root.current;
    const hold = (event: Event) => event.preventDefault();
    node?.addEventListener("wheel", hold, { passive: false });
    return () => node?.removeEventListener("wheel", hold);
  }, []);

  const styles = wheelPickerStyles({ highlight });
  const optionId = (index: number) => `${id}-${index}`;
  return (
    <div
      {...rest}
      ref={(node) => {
        root.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      role="listbox"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-activedescendant={count > 0 ? optionId(chosen) : undefined}
      aria-disabled={disabled || undefined}
      data-slot="wheel-picker"
      data-still={still ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={styles.root({ className })}
      style={{ height: `calc(var(--k-row) * ${visible})`, ...style }}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
    >
      <span aria-hidden="true" className={styles.band()} />
      {/* The drum is what is seen; its far rows fade on purpose, so it is hidden from assistive
          tech, which reads the plain list of options beside it, and its words are drawn by CSS
          rather than written into the page twice. */}
      <div aria-hidden="true" className={styles.drum()}>
        {options.map((option, index) => (
          <div
            key={keyOf(option)}
            ref={(node) => {
              rows.current[index] = node;
            }}
            data-selected={index === chosen ? "" : undefined}
            data-label={labelOf(option)}
            className={styles.option()}
          />
        ))}
      </div>
      {options.map((option, index) => (
        <div
          key={keyOf(option)}
          id={optionId(index)}
          role="option"
          tabIndex={-1}
          aria-selected={index === chosen}
          className="sr-only"
        >
          {labelOf(option)}
        </div>
      ))}
    </div>
  );
}
