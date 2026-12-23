"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken } from "../../system/spring-curve";
import { Marquee } from "../marquee";
import { marqueeMenuPresets } from "./presets";
import { type MarqueeMenuProps, marqueeMenuStyles } from "./styles";

/** The four sides of the strip's window, in px from the list's top left. */
interface Sides {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
const names = ["top", "bottom", "left", "right"] as const;

/** Where the pointer is on the list, in px. */
interface Spot {
  x: number;
  y: number;
}

const share = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

/** The side of `box` the pointer came in by or left by: the one it is past, else the nearest. */
function sideNear(box: Sides, spot: Spot): (typeof names)[number] {
  if (spot.y >= box.bottom) return "bottom";
  if (spot.y <= box.top) return "top";
  // A row is much wider than it is high, so its short sides count for more.
  const away = {
    top: spot.y - box.top,
    bottom: box.bottom - spot.y,
    left: (spot.x - box.left) / 2,
    right: (box.right - spot.x) / 2,
  };
  return names.reduce((a, b) => (away[b] < away[a] ? b : a));
}
/** `box` as it is before it opens from that side: with no size, on it. */
function flatOn(box: Sides, side: (typeof names)[number]): Sides {
  return side === "top" || side === "bottom"
    ? { ...box, top: box[side], bottom: box[side] }
    : { ...box, left: box[side], right: box[side] };
}
const across = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

/**
 * The window the strip is seen through. Each of its sides is a spring, and the one that goes
 * first is stiffer, so the window is drawn out between two rows and then pulls together.
 */
function createWindow(
  sheet: HTMLElement,
  settings: () => { stretch: number; follow: number },
  onRest: () => void,
) {
  let now: Sides | undefined;
  let goal: Sides | undefined;
  let shut = false;
  const speed: Sides = { top: 0, bottom: 0, left: 0, right: 0 };
  let spot: Spot = { x: 0, y: 0 };
  let lean = 0;
  /** The side it opens from or closes to: the strip slides along with the window there. */
  let door: { side: (typeof names)[number]; row: Sides } | undefined;
  let slip: Spot = { x: 0, y: 0 };
  let [frame, last] = [0, 0];

  const draw = () => {
    if (!now) return;
    const { stretch } = settings();
    const { top, bottom, left, right } = now;
    const wide = right - left;
    // The middle of a fast side hangs behind its ends, as a sheet of water does.
    const drag = (of: "top" | "bottom") =>
      Math.max(-46, Math.min(46, -speed[of] * 0.03)) * stretch + lean;
    const x = Math.min(right - wide * 0.1, Math.max(left + wide * 0.1, spot.x || left + wide / 2));
    const [a, b] = [left + (x - left) * 0.45, right - (right - x) * 0.45];
    const [up, low] = [top + drag("top"), bottom + drag("bottom")];
    const at = (...values: number[]) => values.map((value) => value.toFixed(1)).join(" ");
    sheet.style.clipPath = `path("M${at(left, top)}C${at(a, top, a, up, x, up)}C${at(b, up, b, top, right, top)}L${at(right, bottom)}C${at(b, bottom, b, low, x, low)}C${at(a, low, a, bottom, left, bottom)}Z")`;
    sheet.style.setProperty("--menu-slip", `${slip.x.toFixed(1)}px ${slip.y.toFixed(1)}px`);
  };

  const step = (time: number) => {
    const seconds = last ? Math.min(0.034, (time - last) / 1000) : 1 / 60;
    last = time;
    if (!now || !goal) return;
    const { stretch, follow } = settings();
    const [stiffness, damping] = readSpringToken(sheet, "--spring-gentle", [260, 30]);
    const down = goal.top + goal.bottom > now.top + now.bottom;
    let rest = 0;
    for (const side of names) {
      const first = side === (down ? "bottom" : "top");
      const slow = first || side === "left" || side === "right" ? 1 : 1 - 0.62 * stretch;
      for (let i = 0; i < 4; i++) {
        speed[side] +=
          ((goal[side] - now[side]) * stiffness * slow - speed[side] * damping * Math.sqrt(slow)) *
          (seconds / 4);
        now[side] += speed[side] * (seconds / 4);
      }
      rest = Math.max(rest, Math.abs(goal[side] - now[side]), Math.abs(speed[side]) / 20);
    }
    const keep = Math.exp(-seconds * 14);
    slip = { x: slip.x * keep, y: slip.y * keep };
    if (door) {
      const far = across[door.side];
      const gap = now[far] - door.row[far];
      slip = far === "top" || far === "bottom" ? { x: 0, y: gap } : { x: gap, y: 0 };
    }
    const middle = (goal.top + goal.bottom) / 2;
    const most = (goal.bottom - goal.top) * 0.3;
    const pull = shut ? 0 : Math.max(-most, Math.min(most, (spot.y - middle) * 0.6)) * follow;
    lean += (pull - lean) * (1 - Math.exp(-seconds * 12));
    rest = Math.max(rest, Math.abs(pull - lean));
    if (!shut) rest = Math.max(rest, Math.abs(slip.x), Math.abs(slip.y));
    if (rest < 0.25) {
      Object.assign(now, goal);
      slip = { x: 0, y: 0 };
      Object.assign(speed, { top: 0, bottom: 0, left: 0, right: 0 });
      [frame, last] = [0, 0];
      if (shut) {
        now = undefined;
        sheet.style.clipPath = "";
      } else draw();
      onRest();
      return;
    }
    draw();
    frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  return {
    /** Moves to a row, or opens there from the side `from` is at. */
    to(row: Sides, from: Spot, jump: boolean) {
      spot = from;
      shut = false;
      goal = row;
      door = undefined;
      if (jump) {
        now = { ...row };
        [lean, slip] = [0, { x: 0, y: 0 }];
        draw();
        return;
      }
      if (!now) {
        door = { side: sideNear(row, from), row };
        now = flatOn(row, door.side);
        lean = 0;
      }
      wake();
    },
    /** Closes toward the side the pointer left by. */
    away(from: Spot, jump: boolean) {
      if (!now || !goal || shut) return;
      shut = true;
      spot = from;
      if (jump) {
        now = undefined;
        sheet.style.clipPath = "";
        onRest();
        return;
      }
      door = { side: sideNear(goal, from), row: goal };
      goal = flatOn(goal, door.side);
      wake();
    },
    point(from: Spot) {
      spot = from;
      if (settings().follow > 0 && now && !shut) wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      [frame, last] = [0, 0];
      now = undefined;
      sheet.style.clipPath = "";
    },
  };
}

/** The copies of a row's words and picture that fill the strip, by name. */
const copies = ["a", "b", "c", "d"];

/**
 * Big rows of links, each with a running strip of its words and picture. One window over the rows
 * shows the strip of the row that is pointed at or has focus, and glides between them.
 */
export function MarqueeMenu(props: MarqueeMenuProps) {
  const {
    items,
    current,
    onPick,
    label = "Main",
    speed = "normal",
    follow = 0.4,
    stretch = 0.6,
    color = "foreground",
    align = "start",
    dividers = true,
    className,
    ref,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
    ...rest
  } = withPreset<MarqueeMenuProps>(props, marqueeMenuPresets);
  const own = useRef<HTMLElement | null>(null);
  const list = useRef<HTMLUListElement | null>(null);
  const sheet = useRef<HTMLDivElement | null>(null);
  const pane = useRef<ReturnType<typeof createWindow> | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [lit, setLit] = useState(-1);
  /** The rows whose strips are there: the lit one, and those the window is still leaving. */
  const [live, setLive] = useState<readonly number[]>([]);
  const newest = useRef({ lit, stretch, follow });
  newest.current = { lit, stretch: share(stretch), follow: share(follow) };
  const styles = marqueeMenuStyles({ align, dividers });

  useEffect(() => {
    if (!sheet.current) return;
    const made = createWindow(
      sheet.current,
      () => newest.current,
      () => setLive(newest.current.lit < 0 ? [] : [newest.current.lit]),
    );
    pane.current = made;
    return () => {
      made.stop();
      pane.current = null;
    };
  }, []);
  // Off screen or in a hidden tab nothing is pointed at, so nothing is left running.
  useEffect(() => {
    if (onScreen) return;
    pane.current?.stop();
    setLit(-1);
    setLive([]);
  }, [onScreen]);

  const rowBox = (index: number): Sides | undefined => {
    const [row, root] = [list.current?.children[index], list.current?.parentElement];
    if (!row || !root) return;
    const [box, frame] = [row.getBoundingClientRect(), root.getBoundingClientRect()];
    return {
      top: box.top - frame.top,
      bottom: box.bottom - frame.top,
      left: box.left - frame.left,
      right: box.right - frame.left,
    };
  };
  const light = (index: number, from?: Spot) => {
    const box = rowBox(index);
    if (!box) return;
    const before = newest.current.lit < 0 ? index : newest.current.lit;
    newest.current.lit = index;
    setLit(index);
    // The rows it passes over on the way are seen through it too.
    const [first, last] = [Math.min(before, index), Math.max(before, index)];
    setLive((rows) => [
      ...new Set(
        [...rows, ...items.keys()].filter((i) => rows.includes(i) || (i >= first && i <= last)),
      ),
    ]);
    const rtl = list.current && getComputedStyle(list.current).direction === "rtl";
    // By keyboard it comes in from the start edge, half way up the row.
    const start = { x: rtl ? box.right : box.left, y: (box.top + box.bottom) / 2 };
    pane.current?.to(box, from ?? start, still);
  };
  const dim = (from?: Spot) => {
    if (newest.current.lit < 0) return;
    const box = rowBox(newest.current.lit);
    newest.current.lit = -1;
    setLit(-1);
    pane.current?.away(
      from ?? { x: box?.left ?? 0, y: ((box?.top ?? 0) + (box?.bottom ?? 0)) / 2 },
      still,
    );
  };
  const spotOf = (event: PointerEvent): Spot => {
    const frame = own.current?.getBoundingClientRect();
    return { x: event.clientX - (frame?.left ?? 0), y: event.clientY - (frame?.top ?? 0) };
  };
  const rowOf = (target: EventTarget | null) => {
    const row = target instanceof Element ? target.closest("li") : null;
    return row ? [...(list.current?.children ?? [])].indexOf(row) : -1;
  };

  return (
    <nav
      aria-label={label}
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="marquee-menu"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.pointerType === "touch") return;
        const index = rowOf(event.target);
        if (index >= 0 && index !== newest.current.lit) light(index, spotOf(event));
        else if (!still) pane.current?.point(spotOf(event));
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        const focused = rowOf(own.current?.querySelector("a:focus-visible") ?? null);
        if (focused >= 0) light(focused);
        else dim(spotOf(event));
      }}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        onFocus?.(event);
        const index = rowOf(event.target);
        if (index >= 0 && event.target.matches(":focus-visible")) light(index);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) dim();
      }}
    >
      <ul ref={list} className={styles.list()}>
        {items.map((item, index) => (
          <li key={item.href} data-lit={index === lit ? "" : undefined}>
            <a
              href={item.href}
              aria-current={item.href === current ? "page" : undefined}
              className={styles.link()}
              onClick={(event) => onPick?.(item, event)}
            >
              {item.href === current ? <span aria-hidden="true" className={styles.here()} /> : null}
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <div
        ref={sheet}
        aria-hidden="true"
        inert
        data-sheet=""
        className={styles.sheet()}
        style={
          {
            "--menu-strip": tokenColor(color),
            // Dark words on a light ground and light ones on a dark ground, whatever the colour.
            "--menu-strip-ink":
              color === "foreground"
                ? "var(--background)"
                : "oklch(from var(--menu-strip) clamp(0, (0.66 - l) * 1000, 1) 0 0)",
          } as CSSProperties
        }
      >
        {items.map((item, index) => {
          if (!live.includes(index)) return null;
          const box = rowBox(index);
          return (
            <div
              key={item.href}
              data-strip={item.label}
              className={styles.strip()}
              style={{ top: box?.top, height: box ? box.bottom - box.top : undefined }}
            >
              <Marquee label={item.label} speed={speed} tabIndex={-1} className="w-full">
                {copies.flatMap((copy) => [
                  <span key={`${copy}-words`} className={styles.words()}>
                    {item.label}
                  </span>,
                  item.image ? (
                    <img key={copy} src={item.image} alt="" className={styles.picture()} />
                  ) : (
                    <span key={copy} className={styles.mark()} />
                  ),
                ])}
              </Marquee>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
