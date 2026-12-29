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
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { zoomLensPresets } from "./presets";
import { type ZoomLensProps, zoomLensStyles } from "./styles";

const keep = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Number.isFinite(value) ? value : least));

/** How long a finger rests before the lens shows, in ms, and how far it may slip, in px. */
const holdFor = 320;
const slip = 8;
/** The open middle of the ring, as a share of its radius. */
const ringHole = 0.6;

/** The colour behind an element: the nearest one round it that is painted. */
const groundOf = (element: HTMLElement) => {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (color && !/^(?:transparent|rgba\(.*,\s*0\)|.*\/\s*0\))$/.test(color)) return color;
  }
  return "var(--background)";
};

type LensMap = import("./zoom-lens.engine").LensMap;

/** What holds the lens: nothing, the pointer, a finger or the keyboard. */
type Held = "" | "pointer" | "touch" | "keys";

/** Shows what is under the pointer enlarged, or lays a piece of clear glass on the content. */
export function ZoomLens(props: ZoomLensProps) {
  const {
    src,
    alt = "",
    zoomSrc,
    children,
    style = "zoom",
    zoom = 2,
    size = 160,
    glass = "bead",
    bend = 0.8,
    fringe = 0.4,
    softness = 0.18,
    tint = 0,
    color = "accent",
    shadow = 0.5,
    lag = 0.4,
    rest = [0.5, 0.5],
    label = "Magnifier",
    hint = "Arrow keys move the lens, Escape puts it away",
    className,
    ref,
  } = withPreset<ZoomLensProps>(props, zoomLensPresets);
  const id = useId().replace(/[^\w-]/g, "");
  const own = useRef<HTMLDivElement | null>(null);
  const lens = useRef<HTMLDivElement | null>(null);
  const copy = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [held, setHeld] = useState<Held>("");
  // The copy is only in the page once the lens has been asked for.
  const [asked, setAsked] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0, ground: "" });
  const [map, setMap] = useState<LensMap>({ url: "", pad: 0, scale: 0 });
  const isGlass = style === "glass";
  const hole = isGlass && glass === "ring" ? ringHole : 0;
  const radius = keep(size, 80, 320) / 2;
  const times = keep(zoom, 1.5, 4);
  // Through a ring things are bent but not enlarged, so its open middle meets them.
  const larger = hole ? 1 : times;
  const soft = keep(softness, 0, 1);
  const parted = keep(fringe, 0, 1) * 0.16;
  const shown = held !== "" || isGlass;
  const styles = zoomLensStyles({ style });

  /** Where the lens is, where it is going, and how far above its point it is held. */
  const spot = useRef({ x: 0, y: 0, toX: 0, toY: 0, lift: 0, toLift: 0, placed: false });
  const frame = useRef(0);
  const [restX, restY] = rest;
  const look = useRef({ radius, larger, pad: 0, lag: 0 });
  look.current = { radius, larger, pad: map.pad, lag: still ? 0 : keep(lag, 0, 1) };

  /** Puts the lens where `spot` says, with the copy under it moved the other way. */
  const draw = useRef(() => {
    const { x, y, lift } = spot.current;
    const { radius: half, larger: by, pad } = look.current;
    if (lens.current)
      lens.current.style.transform = `translate(${(x - half).toFixed(2)}px, ${(y - half - lift).toFixed(2)}px)`;
    if (copy.current)
      copy.current.style.transform = `translate(${(half + pad - x * by).toFixed(2)}px, ${(half + pad - y * by).toFixed(2)}px) scale(${by})`;
  });
  const glide = useRef((jump: boolean) => {
    let last = 0;
    const step = (time: number) => {
      const at = spot.current;
      const seconds = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
      last = time;
      const { lag: slow } = look.current;
      const part = jump || slow === 0 ? 1 : 1 - Math.exp(-seconds / (0.01 + slow * 0.22));
      at.x += (at.toX - at.x) * part;
      at.y += (at.toY - at.y) * part;
      at.lift += (at.toLift - at.lift) * part;
      const far = Math.hypot(at.toX - at.x, at.toY - at.y) + Math.abs(at.toLift - at.lift);
      if (far < 0.1) [at.x, at.y, at.lift] = [at.toX, at.toY, at.toLift];
      draw.current();
      // At rest nothing is drawn.
      frame.current = far < 0.1 ? 0 : requestAnimationFrame(step);
    };
    cancelAnimationFrame(frame.current);
    if (jump) step(0);
    else frame.current = requestAnimationFrame(step);
  });

  const aim = (x: number, y: number, by: Exclude<Held, "">, lift = 0) => {
    const root = own.current;
    if (!root) return;
    const at = spot.current;
    at.toX = keep(x, 0, root.offsetWidth);
    at.toY = keep(y, 0, root.offsetHeight);
    at.toLift = lift;
    setAsked(true);
    setHeld(by);
    // A lens that wasn't there shows where it is asked for; one that is there comes along.
    glide.current(!shown || still);
  };
  const letGo = () => {
    setHeld("");
    if (!isGlass || !own.current) return;
    const at = spot.current;
    const rtl = getComputedStyle(own.current).direction === "rtl";
    at.toX = (rtl ? 1 - restX : restX) * own.current.offsetWidth;
    at.toY = restY * own.current.offsetHeight;
    at.toLift = 0;
    glide.current(still || !at.placed);
    at.placed = true;
  };
  const home = useRef(letGo);
  home.current = letGo;

  // The copy is as large as what it copies, and glass lies in its place from the start.
  useEffect(() => {
    const root = own.current;
    if (!root || typeof ResizeObserver !== "function") return;
    const measure = () => {
      setBox({ width: root.offsetWidth, height: root.offsetHeight, ground: groundOf(root) });
      spot.current.placed = false;
      if (isGlass) home.current();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(root);
    // The ground follows the theme.
    const theme = new MutationObserver(measure);
    theme.observe(document.documentElement, { attributes: true });
    return () => {
      watch.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [isGlass]);
  useEffect(() => {
    if (isGlass) home.current();
  }, [isGlass, restX, restY]);

  // The rim's map is drawn once for each shape of lens, when it is first needed.
  const needed = onScreen && (asked || isGlass);
  useEffect(() => {
    if (!needed || misplacesFilters()) return;
    let gone = false;
    import("./zoom-lens.engine").then(({ drawLensMap }) => {
      if (gone || typeof drawLensMap !== "function") return;
      setMap(
        drawLensMap({
          radius,
          zoom: times,
          bend: keep(bend, 0, 1),
          softness: soft,
          hole,
          glass: isGlass,
        }),
      );
    });
    return () => {
      gone = true;
    };
  }, [needed, radius, times, bend, soft, hole, isGlass]);
  useLayoutEffect(() => draw.current(), [map, radius, larger, shown, box]);

  /** A finger that may become a hold. */
  const finger = useRef({ timer: 0, x: 0, y: 0, holding: false });
  const place = (event: { clientX: number; clientY: number }) => {
    const frameBox = own.current?.getBoundingClientRect();
    return [event.clientX - (frameBox?.left ?? 0), event.clientY - (frameBox?.top ?? 0)] as const;
  };
  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "touch") return;
    const [x, y] = place(event);
    const at = spot.current;
    // Text under glass can still be selected with a long press, away from the glass itself.
    if (isGlass && Math.hypot(x - at.x, y - at.y) > radius) return;
    const touch = finger.current;
    Object.assign(touch, { x, y, holding: false });
    window.clearTimeout(touch.timer);
    touch.timer = window.setTimeout(() => {
      touch.holding = true;
      aim(touch.x, touch.y, "touch", radius + 24);
    }, holdFor);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const [x, y] = place(event);
    if (event.pointerType === "touch") {
      const touch = finger.current;
      if (touch.holding) aim(x, y, "touch", radius + 24);
      else if (Math.hypot(x - touch.x, y - touch.y) > slip) window.clearTimeout(touch.timer);
      return;
    }
    // While a mouse is selecting text the glass stays out of the way.
    if (event.pointerType === "mouse" && event.buttons > 0) return;
    aim(x, y, "pointer");
  };
  const end = () => {
    window.clearTimeout(finger.current.timer);
    if (!finger.current.holding) return;
    finger.current.holding = false;
    letGo();
  };
  useEffect(() => {
    const root = own.current;
    if (!root) return;
    // Once held, the finger moves the lens and not the page, and no menu opens under it.
    const keepPage = (event: Event) => {
      if (finger.current.holding && event.cancelable) event.preventDefault();
    };
    root.addEventListener("touchmove", keepPage, { passive: false });
    root.addEventListener("contextmenu", keepPage);
    return () => {
      window.clearTimeout(finger.current.timer);
      root.removeEventListener("touchmove", keepPage);
      root.removeEventListener("contextmenu", keepPage);
    };
  }, []);

  const keys = (event: KeyboardEvent<HTMLElement>) => {
    const root = own.current;
    if (!root || event.target !== root) return;
    const way = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (event.key === "Escape" && held) {
      event.preventDefault();
      event.stopPropagation();
      letGo();
    }
    if (!way) return;
    event.preventDefault();
    const at = spot.current;
    const step = event.shiftKey ? 8 : 32;
    const [x = 0, y = 0] = way;
    // The first press shows it in the middle, or where the glass lies.
    if (!shown) aim(root.offsetWidth / 2, root.offsetHeight / 2, "keys");
    else aim(at.toX + x * step, at.toY + y * step, "keys");
  };

  const picture = (from: string | undefined, hidden = false) => (
    <img src={from} alt={hidden ? "" : alt} draggable={false} className={styles.picture()} />
  );
  const side = (radius + map.pad) * 2;
  const holeAt = `${ringHole * 100}%`;
  const ring = hole
    ? {
        maskImage: `radial-gradient(closest-side, transparent calc(${holeAt} - 0.5px), black calc(${holeAt} + 0.5px))`,
      }
    : undefined;
  const fade = soft * 60;
  const parts = [
    ["red", 1 - parted, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
    ["green", 1, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
    ["blue", 1 + parted, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
  ] as const;

  return (
    // biome-ignore lint/a11y/useSemanticElements: it groups the content and its lens, not form fields
    <div
      ref={shareRef(own, ref)}
      role="group"
      aria-label={label}
      aria-describedby={`${id}-hint`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys move the lens, so it takes focus
      tabIndex={0}
      data-slot="zoom-lens"
      data-still={still ? "" : undefined}
      data-held={held || undefined}
      className={styles.root({
        className: [
          !isGlass && "[-webkit-touch-callout:none] pointer-coarse:select-none",
          held === "touch" && "select-none",
          className,
        ],
      })}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") letGo();
      }}
      onKeyDown={keys}
      onBlur={(event) => {
        if (held === "keys" && event.target === own.current) letGo();
      }}
    >
      {src ? picture(src) : children}
      <span id={`${id}-hint`} hidden>
        {hint}
      </span>
      <div
        ref={lens}
        aria-hidden="true"
        inert
        data-lens=""
        className={styles.lens()}
        style={{ "--lens-size": `${radius * 2}px` } as CSSProperties}
      >
        {map.url && parted + soft + bend > 0 ? (
          <svg aria-hidden="true" width="0" height="0" className="absolute">
            <filter
              id={`${id}-bend`}
              x="0"
              y="0"
              width={side}
              height={side}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={map.url}
                x="0"
                y="0"
                width={side}
                height={side}
                preserveAspectRatio="none"
                result="map"
              />
              {(parted > 0 ? parts : parts.slice(1, 2)).map(([name, by]) => (
                <feDisplacementMap
                  key={name}
                  in="SourceGraphic"
                  in2="map"
                  scale={map.scale * by}
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result={parted > 0 ? `${name}-moved` : "bent"}
                />
              ))}
              {/* Each colour is bent a little more than the last, and the three are put together. */}
              {parted > 0
                ? parts.map(([name, , only]) => (
                    <feColorMatrix key={name} in={`${name}-moved`} values={only} result={name} />
                  ))
                : null}
              {parted > 0 ? <feBlend in="red" in2="green" mode="screen" result="two" /> : null}
              {parted > 0 ? <feBlend in="two" in2="blue" mode="screen" result="bent" /> : null}
              {/* The rim's blur, let in by the map's blue. */}
              {isGlass && soft > 0 ? (
                <>
                  <feGaussianBlur in="bent" stdDeviation={1 + soft * 7} result="blurred" />
                  <feColorMatrix
                    in="map"
                    values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0"
                    result="rim"
                  />
                  <feComposite in="blurred" in2="rim" operator="in" result="soft-rim" />
                  <feMerge>
                    <feMergeNode in="bent" />
                    <feMergeNode in="soft-rim" />
                  </feMerge>
                </>
              ) : null}
            </filter>
          </svg>
        ) : null}
        <div data-shown={shown && box.ground ? "" : undefined} className={styles.show()}>
          {isGlass ? (
            <div
              data-shadow=""
              className={styles.shadow()}
              style={{
                opacity: keep(shadow, 0, 1),
                translate: `0 ${radius * 0.16}px`,
                filter: `blur(${radius * 0.12}px)`,
                ...(hole
                  ? {
                      border: `${radius * (1 - hole)}px solid color-mix(in oklab, black 70%, transparent)`,
                    }
                  : { background: "color-mix(in oklab, black 70%, transparent)" }),
              }}
            />
          ) : null}
          <div
            data-window=""
            className={styles.window()}
            style={
              isGlass
                ? ring
                : { maskImage: `radial-gradient(closest-side, black ${100 - fade}%, transparent)` }
            }
          >
            <div
              className={styles.bent()}
              style={{
                inset: -map.pad,
                backgroundColor: box.ground,
                filter: map.url ? `url(#${id}-bend)` : undefined,
              }}
            >
              <div
                ref={copy}
                data-copy=""
                className={styles.copy()}
                style={{ width: box.width, height: box.height }}
              >
                {asked || isGlass ? (src ? picture(zoomSrc ?? src, true) : children) : null}
              </div>
            </div>
          </div>
          <div
            data-light=""
            className={styles.light()}
            style={
              isGlass
                ? { ...glassLight(radius, hole, keep(tint, 0, 1), tokenColor(color)), ...ring }
                : loupeEdge(soft)
            }
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Safari, and every browser on an iPhone, lays an SVG filter over the whole enlarged copy instead of
 * the part in the lens, so the lens comes out empty. There it enlarges without bending its rim.
 */
const misplacesFilters = () => navigator.vendor.startsWith("Apple");

const white = (share: number) =>
  `color-mix(in oklab, white ${(share * 100).toFixed(1)}%, transparent)`;
const black = (share: number) =>
  `color-mix(in oklab, black ${(share * 100).toFixed(1)}%, transparent)`;

/** The edge of the plain lens: a fine bright line and a soft shadow, fainter the softer it is. */
const loupeEdge = (soft: number) =>
  ({
    opacity: 1 - soft * 0.8,
    "--lens-edge": `inset 0 0 0 1.5px ${white(0.85)}, 0 0 0 0.5px ${black(0.35)}, 0 6px 22px ${black(0.35)}`,
  }) as CSSProperties;

/** How light lies on the glass: a tint, bright and dark edges, and a gleam from the upper left. */
function glassLight(radius: number, hole: number, tint: number, color: string): CSSProperties {
  const middle = ((1 + hole) / 2) * 100;
  return {
    background: [
      hole
        ? `conic-gradient(from 300deg, ${white(0.5)}, transparent 50deg, ${white(0.06)} 140deg, ${white(0.34)} 180deg, transparent 225deg, ${white(0.5)})`
        : `radial-gradient(ellipse 34% 20% at 34% 17%, ${white(0.85)}, transparent)`,
      hole
        ? `radial-gradient(closest-side, ${black(0.28)} ${hole * 100}%, transparent ${hole * 100 + 9}%, transparent 90%, ${black(0.2)})`
        : `radial-gradient(ellipse 60% 34% at 62% 88%, ${white(0.4)}, transparent)`,
      hole
        ? `radial-gradient(closest-side, transparent ${middle - 9}%, ${white(0.16)} ${middle}%, transparent ${middle + 9}%)`
        : `radial-gradient(closest-side, transparent 72%, ${black(0.16)} 96%, ${black(0.3)})`,
      `linear-gradient(color-mix(in oklab, ${color} ${tint * 70}%, transparent), color-mix(in oklab, ${color} ${tint * 70}%, transparent))`,
    ].join(", "),
    "--lens-edge": `inset 0 0 0 1px ${white(0.45)}, inset 0 ${radius * 0.03}px ${radius * 0.06}px ${white(0.6)}`,
  } as CSSProperties;
}
