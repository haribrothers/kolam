"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { useInks } from "../../system/ink";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken } from "../../system/spring-curve";
import { Toolbar, ToolbarButton } from "../toolbar";
import { Tooltip } from "../tooltip";
import { magnifyBarPresets } from "./presets";
import { type MagnifyBarItem, type MagnifyBarProps, magnifyBarStyles } from "./styles";

const keep = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Number.isFinite(value) ? value : least));

const cellsOf = (root: HTMLElement | null) => [
  ...(root?.querySelectorAll<HTMLElement>("[data-cell]") ?? []),
];

/** The bar or list as the springs need it: one middle for each item, along the way it runs. */
interface Row {
  middles: number[];
  /** Draws every item at its nearness, 0 to 1. The pointer's place comes with it, in px. */
  draw: (near: readonly number[], at: number) => void;
}

/**
 * How near each item is to the pointer, from 0 to 1, each on a spring of its own. It draws frames
 * only until every spring has settled.
 */
function createNearness(
  root: HTMLElement,
  measure: () => Row,
  settings: () => { reach: number; bounce: number },
) {
  let row: Row | undefined;
  let near: number[] = [];
  let speed: number[] = [];
  let at = 0;
  let there = false;
  let [frame, last] = [0, 0];

  const goal = (middle: number) => {
    if (!there) return 0;
    const share = Math.min(1, Math.abs(at - middle) / settings().reach);
    return (1 + Math.cos(share * Math.PI)) / 2;
  };
  const step = (time: number) => {
    if (!row) return;
    const seconds = last ? Math.min(0.034, (time - last) / 1000) : 1 / 60;
    last = time;
    const [stiffness, damping] = readSpringToken(root, "--spring-snappy", [500, 32]);
    const loose = damping * (1.2 - 0.85 * settings().bounce);
    let moving = 0;
    row.middles.forEach((middle, i) => {
      const to = goal(middle);
      let [value, pace] = [near[i] ?? 0, speed[i] ?? 0];
      for (let n = 0; n < 4; n++) {
        pace += ((to - value) * stiffness - pace * loose) * (seconds / 4);
        value += pace * (seconds / 4);
      }
      if (Math.abs(to - value) < 0.002 && Math.abs(pace) < 0.02) [value, pace] = [to, 0];
      else moving++;
      near[i] = value;
      speed[i] = pace;
    });
    row.draw(near, at);
    if (moving) frame = requestAnimationFrame(step);
    else [frame, last] = [0, 0];
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };
  return {
    /** The pointer or the focus is at this place on the item with this number, or at `px`. */
    to(place: { px: number } | { item: number }) {
      if (!there) row = measure();
      if (near.length !== row?.middles.length) {
        near = row?.middles.map(() => 0) ?? [];
        speed = [...near];
      }
      there = true;
      at = "px" in place ? place.px : (row?.middles[place.item] ?? 0);
      wake();
    },
    away() {
      if (!there) return;
      there = false;
      wake();
    },
    /** Puts everything back at once. */
    stop() {
      cancelAnimationFrame(frame);
      [frame, last, there] = [0, 0, false];
      near = near.map(() => 0);
      speed = [...near];
      row?.draw(near, at);
    },
  };
}

/** A bar of icons that grow toward the pointer, or a list of links that slide out near it. */
export function MagnifyBar(props: MagnifyBarProps) {
  const {
    items,
    onPick,
    label = "Apps",
    orientation = "horizontal",
    magnify = 1.6,
    reach = 200,
    itemSize = 48,
    gap = 10,
    bounce = 0.3,
    launch = true,
    labels = true,
    shift = 24,
    showIndex = false,
    className,
    ref,
  } = withPreset<MagnifyBarProps>(props, magnifyBarPresets);
  const text = items.every(({ icon }) => icon === undefined || icon === null);
  const own = useRef<HTMLDivElement | null>(null);
  const plate = useRef<HTMLSpanElement | null>(null);
  const springs = useRef<ReturnType<typeof createNearness> | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const inks = useInks(
    own,
    items.map(({ color }) => tokenColor(color ?? "foreground")),
  );
  const [rtl, setRtl] = useState(false);
  const upright = orientation === "vertical";
  const size = keep(itemSize, 24, 96);
  const most = keep(magnify, 1.2, 2) - 1;
  const styles = magnifyBarStyles({ orientation });
  const look = useRef({ reach, bounce, most, size, upright, text });
  look.current = {
    reach: Math.max(1, reach),
    bounce: keep(bounce, 0, 1),
    most,
    size,
    upright,
    text,
  };

  useEffect(() => {
    const root = own.current;
    if (!root) return;
    setRtl(getComputedStyle(root).direction === "rtl");
    const measure = (): Row => {
      const { text: rows, upright: up } = look.current;
      const list = cellsOf(root);
      const down = rows || up;
      const middles = list.map((cell) =>
        down ? cell.offsetTop + cell.offsetHeight / 2 : cell.offsetLeft + cell.offsetWidth / 2,
      );
      if (rows)
        return {
          middles,
          draw: (near) => {
            for (const [i, cell] of list.entries())
              cell.style.setProperty("--near", (near[i] ?? 0).toFixed(3));
          },
        };
      // On a touch screen an icon is at least 44 px, whatever its size here.
      const wide = list[0]?.offsetWidth ?? look.current.size;
      return {
        middles,
        draw: (near, at) => {
          const extra = middles.map((_, i) => wide * look.current.most * (near[i] ?? 0));
          // Every icon makes room for the growth of those before it, and the place under the
          // pointer stays where it is: what is before it goes one way, what is after the other.
          let before = 0;
          for (const [i, middle] of middles.entries())
            before += (extra[i] ?? 0) * keep((at - (middle - wide / 2)) / wide, 0, 1);
          // In a row that reads right to left the first item is the last one along.
          const order = middles
            .map((_, i) => i)
            .sort((a, b) => (middles[a] ?? 0) - (middles[b] ?? 0));
          let along = -before;
          for (const i of order) {
            const grown = extra[i] ?? 0;
            const cell = list[i];
            const move = along + grown / 2;
            along += grown;
            if (!cell) continue;
            const face = cell.querySelector<HTMLElement>("[data-face]");
            cell.style.transform =
              move || grown ? `translate${up ? "Y" : "X"}(${move.toFixed(2)}px)` : "";
            cell.style.setProperty("--bar-lift", `${grown.toFixed(2)}px`);
            if (face) face.style.transform = grown ? `scale(${(1 + grown / wide).toFixed(4)})` : "";
          }
          const ground = plate.current?.style;
          ground?.setProperty(up ? "top" : "left", `${(-before).toFixed(2)}px`);
          ground?.setProperty(up ? "bottom" : "right", `${(-along).toFixed(2)}px`);
        },
      };
    };
    const made = createNearness(root, measure, () => look.current);
    springs.current = made;
    return () => {
      made.stop();
      plate.current?.removeAttribute("style");
      springs.current = null;
    };
  }, [items.length, orientation, itemSize, gap, text]);
  useEffect(() => {
    if (still || !onScreen) springs.current?.stop();
  }, [still, onScreen]);

  /** On a touch screen icons keep their size. */
  const grows = () => !still && !window.matchMedia?.("(pointer: coarse)").matches;
  const point = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || !grows()) return;
    const frame = event.currentTarget.getBoundingClientRect();
    springs.current?.to({
      px: text || upright ? event.clientY - frame.top : event.clientX - frame.left,
    });
  };
  const focused = () => {
    const target = own.current?.querySelector(":focus-visible");
    return target ? cellsOf(own.current).findIndex((cell) => cell.contains(target)) : -1;
  };
  const settle = () => {
    const item = focused();
    if (item >= 0 && grows()) springs.current?.to({ item });
    else springs.current?.away();
  };
  const moves = {
    onPointerMove: point,
    onPointerLeave: settle,
    onFocus: settle,
    onBlur: settle,
  };

  if (text) {
    return (
      <nav
        ref={shareRef<HTMLElement>(own, ref)}
        aria-label={label}
        data-slot="magnify-bar"
        data-still={still ? "" : undefined}
        className={styles.root({ className })}
        style={{ "--bar-shift": `${Math.max(0, shift)}px` } as CSSProperties}
        {...moves}
      >
        <ul className={styles.list()}>
          {items.map((item, index) => (
            <li key={item.label} data-cell="">
              <a
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={styles.row()}
                onClick={(event) => {
                  onPick?.(item, event);
                  item.onSelect?.();
                }}
              >
                <span aria-hidden="true" className={styles.rule()} />
                <span className={styles.words()}>
                  {showIndex ? (
                    <span aria-hidden="true" className={styles.index()}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  ) : null}
                  {item.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  const hop = (index: number) => {
    const face = cellsOf(own.current)[index]?.querySelector<HTMLElement>("[data-hop]");
    const up = (share: number) =>
      upright ? `translateX(${share * size * (rtl ? -1 : 1)}px)` : `translateY(${-share * size}px)`;
    face?.animate?.(
      [
        { transform: up(0), easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: up(0.5), offset: 0.32, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: up(0), offset: 0.64, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: up(0.12), offset: 0.8, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: up(0) },
      ],
      { duration: 720 },
    );
  };
  const pick = (item: MagnifyBarItem, index: number) => (event: MouseEvent<HTMLElement>) => {
    onPick?.(item, event);
    if (launch && item.onSelect && !item.active && !still) hop(index);
    item.onSelect?.();
    if (!item.href || event.defaultPrevented) return;
    // The toolbar's items are buttons, so a link is followed as its anchor would be.
    const link = document.createElement("a");
    Object.assign(link, {
      href: item.href,
      target: event.metaKey || event.ctrlKey ? "_blank" : "",
    });
    link.click();
  };

  return (
    <div
      ref={shareRef(own, ref)}
      data-slot="magnify-bar"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--bar-item": `max(${size}px, var(--bar-least, 0px))`,
          "--bar-gap": `${Math.max(0, gap)}px`,
        } as CSSProperties
      }
      {...moves}
    >
      <span ref={plate} aria-hidden="true" data-plate="" className={styles.plate()} />
      <Toolbar aria-label={label} orientation={orientation} className={styles.bar()}>
        {items.map((item, index) => (
          <Cell
            key={item.label}
            className={styles.cell()}
            tip={labels ? item.label : undefined}
            tipClass={styles.tip()}
            side={upright ? (rtl ? "left" : "right") : "top"}
          >
            <ToolbarButton
              aria-label={
                item.badge
                  ? `${item.label}, ${item.badge} ${item.badgeLabel ?? "unread"}`
                  : item.label
              }
              aria-current={item.active ? (item.href ? "page" : "true") : undefined}
              role={item.href ? "link" : undefined}
              className={styles.button({ className: "group/item" })}
              onClick={pick(item, index)}
            >
              <span data-hop="" className="absolute inset-0">
                <span
                  data-face=""
                  className={styles.face({ className: item.color ? styles.tinted() : undefined })}
                  style={
                    item.color
                      ? ({
                          "--bar-tint": tokenColor(item.color),
                          "--bar-ink": inks[index],
                        } as CSSProperties)
                      : undefined
                  }
                >
                  {item.icon}
                  {item.badge ? (
                    <span aria-hidden="true" className={styles.badge()}>
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                </span>
              </span>
              {item.active ? <span aria-hidden="true" className={styles.dot()} /> : null}
            </ToolbarButton>
          </Cell>
        ))}
      </Toolbar>
    </div>
  );
}

/** One place on the bar. Its label is drawn inside it, so the two move as one. */
function Cell({
  className,
  tip,
  tipClass,
  side,
  children,
}: {
  className: string;
  tip?: ReactNode;
  tipClass: string;
  side: "top" | "left" | "right";
  children: ReactElement;
}) {
  const [cell, setCell] = useState<HTMLElement | null>(null);
  return (
    <span ref={setCell} data-cell="" className={className}>
      {tip === undefined ? (
        children
      ) : (
        <Tooltip content={tip} side={side} delay={0} container={cell} className={tipClass}>
          {children}
        </Tooltip>
      )}
    </span>
  );
}
