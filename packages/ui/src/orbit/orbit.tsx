"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { orbitPresets } from "./presets";
import { type OrbitItem, type OrbitProps, orbitPaths, orbitStyles } from "./styles";

/** An ellipse's height over its width. */
const flat = 0.46;
/** The inner ring's size over the outer one's. */
const inner = 0.56;
/** Points a path is measured at. */
const samples = 360;
/** A pointer moves this far before a press is a drag, in px. */
const slop = 6;

type Point = readonly [number, number];

/** Evenly spaced points of a path, from −1 to 1 each way, before it is turned. */
const measure = (path: string): readonly Point[] => {
  const round = (high: number) =>
    Array.from({ length: samples }, (_, at): Point => {
      const angle = (at / samples) * Math.PI * 2 - Math.PI / 2;
      return [Math.cos(angle), Math.sin(angle) * high];
    });
  if (path === "circle" || typeof document === "undefined") return round(1);
  const [d, box] =
    path === "ellipse"
      ? [`M0 ${-flat}A1 ${flat} 0 0 1 0 ${flat}A1 ${flat} 0 0 1 0 ${-flat}`, false]
      : [orbitPaths[path as keyof typeof orbitPaths] ?? path, true];
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", d);
  // Where the page can't measure a path, the items still go round.
  if (typeof line.getTotalLength !== "function") return round(path === "ellipse" ? flat : 1);
  const long = line.getTotalLength();
  if (!long) return round(1);
  const points = Array.from({ length: samples }, (_, at): Point => {
    const { x, y } = line.getPointAtLength((at / samples) * long);
    return [x, y];
  });
  if (!box) return points;
  // Kolam's own paths know their middle; a path of the Dev's own is set in the middle of its box.
  if (path in orbitPaths) return points.map(([x, y]) => [(x - 16) / 14, (y - 16) / 14]);
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, right, top, bottom] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const half = Math.max(right - left, bottom - top) / 2 || 1;
  return points.map(([x, y]) => [(x - (left + right) / 2) / half, (y - (top + bottom) / 2) / half]);
};

/**
 * How many equal steps to divide a path into for `count` items `size` wide, so that two never meet
 * where the line crosses itself or comes near itself: one or two more than there are items, which
 * leaves a gap, where that keeps them further apart.
 */
const stepsFor = (points: readonly Point[], count: number, size: number) => {
  let [best, most] = [count, 0];
  for (const steps of [count, count + 1, count + 2]) {
    let least = Number.POSITIVE_INFINITY;
    for (let apart = 1; apart < count; apart++)
      for (const [at, [x, y]] of points.entries()) {
        const other = points[Math.round(at + (apart * points.length) / steps) % points.length];
        if (other) least = Math.min(least, Math.hypot(x - other[0], y - other[1]));
      }
    if (least > most) [best, most] = [steps, least];
    if (least >= size) return steps;
  }
  return best;
};

const wrap = (share: number) => share - Math.floor(share);

/**
 * Logos or icons that circle whatever is in the middle, each staying upright. It slows to a stop
 * under the pointer and with focus inside, can be dragged round and thrown, turns by one item with
 * the arrow keys, and always shows a Pause button while it can move. Nothing runs off screen or in
 * a hidden tab, and with reduced motion the items stand still.
 */
export function Orbit(props: OrbitProps) {
  const {
    items,
    center,
    label = "Orbit",
    path = "circle",
    rings = 1,
    radius = 160,
    tilt = -8,
    depth = 0.6,
    showPath = true,
    itemSize = 64,
    itemShape = "round",
    direction = "clockwise",
    speed = 1,
    draggable = true,
    className,
    ref,
    ...rest
  } = withPreset<OrbitProps>(props, orbitPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const places = useRef<(HTMLElement | null)[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const still = useStill(root);
  const onScreen = useOnScreen(root);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const drags = draggable && !still;
  const styles = orbitStyles({ drag: drags, shape: itemShape, still });

  // The room the turned path takes, known before the page is drawn, so nothing shifts.
  const lean = (tilt * Math.PI) / 180;
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  const oval = path === "ellipse";
  const wide = oval ? Math.hypot(cos, flat * sin) : 1;
  const tall = oval ? Math.hypot(sin, flat * cos) : 1;
  const width = 2 * radius * wide + itemSize + 8;
  const height = 2 * radius * tall + itemSize + 8;

  // On two rings, the shorter inner one takes about a third of the items.
  const inside = rings === 2 ? Math.max(1, Math.round((items.length * inner) / (1 + inner))) : 0;
  const outside = Math.max(1, items.length - inside);
  const line = useRef<{ path: string; points: readonly Point[] }>({ path: "", points: [] });
  /** The steps the inner and the outer ring are divided into. */
  const steps = useRef<readonly [number, number]>([inside, outside]);
  const spaced = useRef("");
  const ringOf = (at: number) =>
    at < inside
      ? { size: inner, share: at / steps.current[0], way: -1 }
      : { size: 1, share: (at - inside) / steps.current[1], way: 1 };
  /** Where a place on the path is, in px from the middle, and how far back it is, 0 to 1. */
  const spot = (share: number, size: number) => {
    const { points } = line.current;
    const at = wrap(share) * points.length;
    const [from, to] = [points[Math.floor(at)], points[Math.ceil(at) % points.length]];
    if (!from || !to) return { x: 0, y: 0, back: 0 };
    const part = at - Math.floor(at);
    const x = (from[0] + (to[0] - from[0]) * part) * radius * size;
    const y = (from[1] + (to[1] - from[1]) * part) * radius * size;
    const back = oval ? (1 - y / (flat * radius * size)) / 2 : 0;
    return { x: x * cos - y * sin, y: x * sin + y * cos, back };
  };

  const own = useRef({ phase: 0, speed: 0, turn: 0, hand: false, last: 0, frame: 0 }).current;
  const draw = () => {
    for (const [at, place] of places.current.slice(0, items.length).entries()) {
      if (!place) continue;
      const { size, share, way } = ringOf(at);
      const { x, y, back } = spot(share + own.phase * way, size);
      const deep = oval ? depth * back : 0;
      place.style.transform = `translate(-50%, -50%) translate(${((x / width) * 100 + 50).toFixed(3)}cqw, ${(((y + height / 2) / width) * 100).toFixed(3)}cqw) scale(${(1 - deep * 0.55).toFixed(4)})`;
      place.style.opacity = (1 - deep * 0.55).toFixed(3);
      // The middle is at 500; what is behind it goes under it.
      place.style.zIndex = String(oval && depth ? Math.round(900 - back * 800) : 600);
    }
  };

  const goes = !still && !paused && onScreen;
  const latest = useRef({ draw, goes, wanted: 0, onScreen });
  const base = useRef(12000);
  latest.current = {
    draw,
    goes,
    onScreen,
    wanted:
      goes && !held.pointer && !held.focus
        ? ((direction === "clockwise" ? 1 : -1) * speed * 1000) / base.current
        : 0,
  };
  const wake = () => {
    if (own.frame || !latest.current.onScreen) return;
    const tick = (now: number) => {
      const passed = own.last ? Math.min(0.05, (now - own.last) / 1000) : 1 / 60;
      own.last = now;
      const { wanted, onScreen: seen } = latest.current;
      if (!own.hand) {
        // Slowing down under the pointer and running on after a throw are the same easing.
        own.speed += (wanted - own.speed) * (1 - Math.exp(-passed / 0.45));
        if (!wanted && Math.abs(own.speed) < 0.0008) own.speed = 0;
        const step = own.turn * (1 - Math.exp(-passed / 0.12));
        own.turn = Math.abs(own.turn) < 0.0002 ? 0 : own.turn - step;
        own.phase += own.speed * passed + step;
      }
      latest.current.draw();
      const moves = seen && !own.hand && (own.speed !== 0 || own.turn !== 0 || wanted !== 0);
      own.frame = moves ? requestAnimationFrame(tick) : 0;
      if (!moves) own.last = 0;
    };
    own.frame = requestAnimationFrame(tick);
  };

  useLayoutEffect(() => {
    base.current = tokenMs(root.current, "--duration-ambient", 12000);
    if (still) Object.assign(own, { phase: 0, speed: 0, turn: 0 });
    if (line.current.path !== path) line.current = { path, points: measure(path) };
    // On a circle or an ellipse, evenly spaced is as far apart as the items can be.
    const spread = (count: number, size: number) =>
      path === "circle" || oval
        ? count
        : stepsFor(line.current.points, count, (itemSize + 6) / (radius * size));
    const fits = [path, items.length, inside, itemSize, radius].join(" ");
    if (spaced.current !== fits) {
      spaced.current = fits;
      steps.current = [spread(inside, inner), spread(outside, 1)];
    }
    draw();
    // A path that isn't round is drawn through the points it was measured at.
    for (const [at, node] of lines.current.entries()) {
      if (!node) continue;
      const size = at ? inner : 1;
      const dots = Array.from({ length: samples }, (_, i) => spot(i / samples, size));
      const long = dots.reduce((sum, { x, y }, i) => {
        const before = dots[(i || samples) - 1] as (typeof dots)[number];
        return sum + Math.hypot(x - before.x, y - before.y);
      }, 0);
      node.setAttribute(
        "d",
        `M${dots.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`,
      );
      node.setAttribute("pathLength", String(Math.round(long / 9)));
    }
    wake();
  });
  useEffect(() => {
    if (onScreen) wake();
    return () => {
      cancelAnimationFrame(own.frame);
      own.frame = 0;
      own.last = 0;
    };
  }, [onScreen]);

  const press = useRef<
    | { id: number; x: number; y: number; at: number; moving: boolean; trail: [number, number][] }
    | undefined
  >(undefined);
  const dragged = useRef(false);
  /** The place on the outer path nearest a pointer; near `about`, when that is given. */
  const nearest = (event: PointerEvent<HTMLElement>, about?: number) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = width / (rect.width || width);
    const x = (event.clientX - rect.left - rect.width / 2) * scale;
    const y = (event.clientY - rect.top - rect.height / 2) * scale;
    let [best, least] = [about ?? 0, Number.POSITIVE_INFINITY];
    for (let i = 0; i < 180; i++) {
      // Where the path crosses itself, the hand stays on the part it has hold of.
      const share = about === undefined ? i / 180 : about + (i / 180 - 0.5) * 0.24;
      const at = spot(share, 1);
      const far = Math.hypot(at.x - x, at.y - y);
      if (far < least) [best, least] = [share, far];
    }
    return best;
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    const at = press.current;
    if (!at || at.id !== event.pointerId) return;
    press.current = undefined;
    if (!at.moving) return;
    own.hand = false;
    delete event.currentTarget.dataset.dragging;
    const recent = at.trail.filter(([time]) => event.timeStamp - time < 100);
    const [from, to] = [recent[0], recent.at(-1)];
    const time = from && to ? (to[0] - from[0]) / 1000 : 0;
    own.speed =
      from && to && time > 0.008 ? Math.max(-1.2, Math.min(1.2, (to[1] - from[1]) / time)) : 0;
    wake();
  };

  const content = (item: OrbitItem) => (
    <>
      {item.src ? (
        <img src={item.src} alt="" draggable={false} className={styles.image()} />
      ) : (
        item.icon
      )}
      <span aria-hidden="true" className={styles.label()}>
        {item.label}
      </span>
    </>
  );
  const face = (item: OrbitItem) => {
    const active = styles.item({ active: true });
    if (item.href)
      return (
        <a href={item.href} aria-label={item.label} draggable={false} className={active}>
          {content(item)}
        </a>
      );
    if (item.onSelect)
      return (
        <button type="button" aria-label={item.label} onClick={item.onSelect} className={active}>
          {content(item)}
        </button>
      );
    return (
      <span role="img" aria-label={item.label} className={styles.item()}>
        {content(item)}
      </span>
    );
  };

  const ringsShown = rings === 2 ? [1, inner] : [1];
  const around = (size: number) => 2 * Math.PI * radius * size * (oval ? 0.73 : 1);
  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="orbit"
      data-path={path in orbitPaths || oval || path === "circle" ? path : "custom"}
      data-playing={goes && !held.pointer && !held.focus ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an orbit isn't a form fieldset */}
      <div
        ref={box}
        role="group"
        aria-label={label}
        tabIndex={still ? undefined : 0}
        className={styles.box()}
        style={{ maxWidth: width, aspectRatio: `${width.toFixed(1)} / ${height.toFixed(1)}` }}
        onKeyDown={(event: KeyboardEvent) => {
          const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!by || still) return;
          event.preventDefault();
          own.turn += by / steps.current[1];
          wake();
        }}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) setHeld((was) => ({ ...was, focus: true }));
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setHeld((was) => ({ ...was, focus: false }));
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setHeld((was) => ({ ...was, pointer: true }));
        }}
        onPointerLeave={() => setHeld((was) => ({ ...was, pointer: false }))}
        onPointerDown={(event) => {
          dragged.current = false;
          if (!drags || event.button !== 0) return;
          press.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            at: 0,
            moving: false,
            trail: [],
          };
        }}
        onPointerMove={(event) => {
          const at = press.current;
          if (!at || at.id !== event.pointerId) return;
          if (!at.moving) {
            if (Math.hypot(event.clientX - at.x, event.clientY - at.y) < slop) return;
            at.moving = true;
            at.at = nearest(event);
            dragged.current = true;
            own.hand = true;
            own.turn = 0;
            event.currentTarget.dataset.dragging = "";
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }
          const now = nearest(event, at.at);
          own.phase += now - at.at;
          at.at = now;
          at.trail = [...at.trail.slice(-7), [event.timeStamp, own.phase]];
          wake();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        // The click that ends a drag opens nothing.
        onClickCapture={(event) => {
          if (!dragged.current) return;
          dragged.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {showPath ? (
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
            className={styles.path()}
            style={
              oval && depth
                ? {
                    // The far side of the line is as dim as what stands on it.
                    maskImage: `linear-gradient(to top, black 40%, color-mix(in srgb, black ${Math.round((1 - depth * 0.55) * 100)}%, transparent))`,
                  }
                : undefined
            }
          >
            {ringsShown.map((size) => {
              const dots = path === "circle" || oval ? Math.round(around(size) / 9) : 0;
              const shared = {
                fill: "none",
                stroke: "currentColor",
                strokeWidth: 2.6,
                strokeLinecap: "round" as const,
                ...(dots ? { pathLength: dots } : {}),
                strokeDasharray: "0 1",
              };
              return path === "circle" || oval ? (
                <ellipse
                  key={size}
                  rx={radius * size}
                  ry={radius * size * (oval ? flat : 1)}
                  transform={oval ? `rotate(${tilt})` : undefined}
                  {...shared}
                />
              ) : (
                <path
                  key={size}
                  ref={(node) => {
                    lines.current[size === 1 ? 0 : 1] = node;
                  }}
                  {...shared}
                />
              );
            })}
          </svg>
        ) : null}
        {center ? <div className={styles.centre()}>{center}</div> : null}
        <ul className={styles.list()}>
          {items.map((item, at) => (
            <li
              key={`${at} ${item.label}`}
              ref={(node) => {
                places.current[at] = node;
              }}
              className={styles.place()}
              style={
                {
                  width: `clamp(44px, ${((itemSize / width) * 100).toFixed(2)}cqw, ${itemSize}px)`,
                  aspectRatio: "1",
                } as CSSProperties
              }
            >
              {face(item)}
            </li>
          ))}
        </ul>
      </div>
      {still ? null : (
        <Button
          variant="outline"
          size="icon"
          aria-label={paused ? "Play" : "Pause"}
          onClick={() => setPaused(!paused)}
        >
          <Icon name={paused ? "play" : "pause"} fill="currentColor" />
        </Button>
      )}
    </div>
  );
}
