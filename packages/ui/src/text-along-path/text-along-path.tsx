"use client";

import {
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
import { type KolamPatternName, kolamPatterns } from "../../system/kolam";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { graphemesOf, withFonts } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { textAlongPathPresets } from "./presets";
import { type TextAlongPathProps, textAlongPathSpeeds, textAlongPathStyles } from "./styles";

/** The path laid out at the size it is drawn, in its own units. */
interface Layout {
  /** Where the drawing starts and how big it is, with room for the letters around the path. */
  view: [number, number, number, number];
  /** The font size, the path's length, and how far apart the copies of the text start. */
  size: number;
  length: number;
  every: number;
  copies: number;
  /** What fits on the path. */
  shown: string;
}

/** A colour as red, green and blue, whatever way it is written. */
function readColor(color: string, on: Element): [number, number, number] | undefined {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!pen) return undefined;
  const probe = document.createElement("span");
  probe.style.color = color;
  on.append(probe);
  pen.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  pen.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = pen.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

const light = (color: readonly number[]) =>
  color
    .map((part) => part / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
    .reduce((sum, part, at) => sum + part * ([0.2126, 0.7152, 0.0722][at] ?? 0), 0);

/** The theme colour that reads best on the band: the text's own while it keeps 4.5:1. */
function inkOn(band: string, on: Element): string | undefined {
  const ground = readColor(band, on);
  if (!ground) return undefined;
  const against = (ink: string) => {
    const color = readColor(ink, on);
    if (!color) return 0;
    const [high = 0, low = 0] = [light(color), light(ground)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  };
  const inks = [
    "currentColor",
    "var(--foreground)",
    "var(--background)",
    "var(--accent-foreground)",
    "white",
    "black",
  ];
  return inks.find((ink) => against(ink) >= 4.5) ?? inks[1];
}

/**
 * Text along a kolam curve or a path of your own: still, or moving round it with a button to
 * pause it. With `draggable` it follows the hand, carries on at the speed it was let go and eases
 * back to its own. Screen readers read it once; with reduced motion it rests on its path.
 */
export function TextAlongPath(props: TextAlongPathProps) {
  const {
    text,
    path = "sikku",
    loop = false,
    speed = "normal",
    repeat = false,
    band = false,
    bandColor = "accent-subtle",
    draggable: drags = false,
    className,
    ref,
    ...rest
  } = withPreset(props, textAlongPathPresets);
  const id = useId().replace(/\W/g, "");
  const own = useRef<HTMLElement | null>(null);
  const art = useRef<SVGSVGElement | null>(null);
  const curve = useRef<SVGPathElement | null>(null);
  const measured = useRef<SVGTextElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [held, setHeld] = useState(false);
  const [layout, setLayout] = useState<Layout>();
  const [ink, setInk] = useState<string>();
  const named = path in kolamPatterns ? kolamPatterns[path as KolamPatternName].line : undefined;
  const line = named ?? path;
  const styles = textAlongPathStyles({ drag: drags });

  // The letters keep the font size of the page, so they are sized against the path as it is drawn.
  useLayoutEffect(() => {
    const [node, way, words] = [own.current, curve.current, measured.current];
    if (!node || !way || !words || typeof way.getTotalLength !== "function") return;
    let warned = false;
    const measure = () => {
      const width = node.clientWidth;
      const font = Number.parseFloat(getComputedStyle(node).fontSize) || 16;
      const box = way.getBBox();
      const length = way.getTotalLength();
      if (!width || !length || !box.width) return;
      // Room of one em all round, worked out at the size it leaves for the path itself.
      const size = (font * box.width) / Math.max(font * 2, width - font * 2);
      const view: Layout["view"] = [
        box.x - size,
        box.y - size,
        box.width + size * 2,
        box.height + size * 2,
      ];
      words.style.fontSize = `${size}px`;
      const lengthOf = (value: string) => {
        words.textContent = value;
        return words.getComputedTextLength();
      };
      const whole = lengthOf(text);
      let shown = text;
      if (whole > length) {
        if (!warned && process.env.NODE_ENV !== "production")
          console.warn(`TextAlongPath: "${text}" is longer than its path, so it is cut short.`);
        warned = true;
        const letters = graphemesOf(text.trimEnd());
        while (letters.length > 1 && lengthOf(`${letters.join("")}…`) > length * 0.98)
          letters.pop();
        shown = `${letters.join("").trimEnd()}…`;
      }
      const copies = repeat ? Math.max(1, Math.floor(length / Math.max(1e-6, lengthOf(shown)))) : 1;
      words.textContent = "";
      setLayout({ view, size, length, every: length / copies, copies, shown });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(node);
    const stop = withFonts(measure);
    return () => {
      stop();
      sizes.disconnect();
    };
  }, [text, line, repeat]);

  // The band's text colour is chosen against the theme as it is, and again when the theme changes.
  useLayoutEffect(() => {
    const node = own.current;
    if (!band || !node || typeof CanvasRenderingContext2D === "undefined") return setInk(undefined);
    const pick = () => setInk(inkOn(tokenColor(bandColor), node));
    pick();
    const theme = new MutationObserver(() => requestAnimationFrame(pick));
    theme.observe(document.documentElement, { attributes: true });
    return () => theme.disconnect();
  }, [band, bandColor]);

  // Where the text is and how fast it goes, in path units. Written straight to the text each
  // frame, so nothing renders while it moves.
  const motion = useRef({ at: 0, pace: 0, grabbed: false, near: 0, last: 0 });
  const latest = useRef(layout);
  latest.current = layout;
  const place = () => {
    const now = latest.current;
    if (!now || !art.current) return;
    const { every, length } = now;
    const shift = ((motion.current.at % every) + every) % every;
    art.current.querySelectorAll("textPath").forEach((copy, at) => {
      const start = shift + at * every - (now.copies > 1 ? every : length);
      copy.setAttribute("startOffset", String(Math.round(start * 1000) / 1000));
    });
    // What the slider tells: how far along the path the text starts.
    const share = Math.round(((((motion.current.at % length) + length) % length) / length) * 100);
    const slider = art.current.closest("[role=slider]");
    slider?.setAttribute("aria-valuenow", String(share === 100 ? 0 : share));
  };
  useLayoutEffect(place, [layout]);

  const moves = loop && !held && !still;
  const [thrown, setThrown] = useState(0);
  const runs = onScreen && !still && Boolean(layout) && (moves || thrown > 0);
  useEffect(() => {
    if (!runs) return;
    // How quickly a throw gives way to its own speed.
    const ease = tokenMs(own.current, "--duration-page", 640);
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const time = Math.min(64, Math.max(0, now - last));
      last = now;
      const state = motion.current;
      const cruise = moves ? textAlongPathSpeeds[speed] * (latest.current?.size ?? 1) : 0;
      if (!state.grabbed) {
        state.pace += (cruise - state.pace) * (1 - Math.exp(-time / ease));
        state.at += (state.pace * time) / 1000;
        place();
        if (!moves && Math.abs(state.pace) < (latest.current?.size ?? 1) * 0.02) return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [runs, moves, speed, thrown]);

  /** How far along the path a point on the screen is; close to `near` where the path crosses. */
  const along = (event: PointerEvent, near?: number) => {
    const [way, now, box] = [curve.current, layout, art.current?.getBoundingClientRect()];
    if (!way || !now || !box) return 0;
    const x = now.view[0] + ((event.clientX - box.left) / box.width) * now.view[2];
    const y = now.view[1] + ((event.clientY - box.top) / box.height) * now.view[3];
    let [best, least] = [near ?? 0, Number.POSITIVE_INFINITY];
    const reach = near === undefined ? now.length / 2 : now.length * 0.08;
    for (let step = -60; step <= 60; step += 1) {
      const spot = (near ?? now.length / 2) + (step / 60) * reach;
      const point = way.getPointAtLength(((spot % now.length) + now.length) % now.length);
      const far = (point.x - x) ** 2 + (point.y - y) ** 2;
      if (far < least) [best, least] = [spot, far];
    }
    return best;
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    const state = motion.current;
    if (!state.grabbed) return;
    state.grabbed = false;
    // A hand that stopped before letting go throws nothing.
    if (event.timeStamp - state.last > 80) state.pace = 0;
    event.currentTarget.removeAttribute("data-dragging");
    setThrown((count) => count + 1);
  };
  /** Moves it along by hand: a small push that eases out, or a step with reduced motion. */
  const push = (way: 1 | -1) => {
    const size = layout?.size ?? 1;
    if (still) {
      motion.current.at += way * size * 1.5;
      place();
      return;
    }
    motion.current.pace = way * size * 5;
    setThrown((count) => count + 1);
  };

  const hand = drags
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": "Position along the path",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": 0,
        onKeyDown: (event: KeyboardEvent) => {
          const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (!way) return;
          event.preventDefault();
          push(way as 1 | -1);
        },
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          event.currentTarget.setAttribute("data-dragging", "");
          Object.assign(motion.current, {
            grabbed: true,
            near: along(event),
            pace: 0,
            last: event.timeStamp,
          });
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
          const state = motion.current;
          if (!state.grabbed) return;
          const near = along(event, state.near);
          const moved = near - state.near;
          const time = Math.max(1, event.timeStamp - state.last);
          state.at += moved;
          state.pace += ((moved / time) * 1000 - state.pace) * 0.4;
          state.near = near;
          state.last = event.timeStamp;
          place();
        },
        onPointerUp: release,
        onPointerCancel: release,
      }
    : undefined;
  const [vx, vy, vw, vh] = layout?.view ?? [0, 0, 32, 32];
  const button = (
    label: string,
    icon: "play" | "pause" | "chevron-left" | "chevron-right",
    act: () => void,
  ) => (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={act}
      className={styles.button()}
    >
      <Icon name={icon} />
    </Button>
  );
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="text-along-path"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <span className={styles.full()}>{text}</span>
      <div {...hand} className={styles.track()}>
        <svg
          ref={art}
          // Text starts where its path does; the letters still run the way their script does.
          direction="ltr"
          aria-hidden="true"
          viewBox={`${vx} ${vy} ${vw} ${vh}`}
          fill="currentColor"
          className={styles.art()}
        >
          <path
            ref={curve}
            id={id}
            d={line}
            fill="none"
            stroke={band ? tokenColor(bandColor) : "none"}
            strokeWidth={(layout?.size ?? 0) * 1.55}
            strokeLinecap="round"
            strokeLinejoin="round"
            data-band={band ? "" : undefined}
            className={styles.band()}
          />
          <text ref={measured} visibility="hidden" xmlSpace="preserve" />
          {layout ? (
            <text
              xmlSpace="preserve"
              dy=".34em"
              style={{ fontSize: layout.size, fill: band ? ink : undefined }}
            >
              {Array.from({ length: layout.copies + 1 }, (_, copy) => (
                <textPath key={copy} href={`#${id}`}>
                  {layout.shown}
                </textPath>
              ))}
            </text>
          ) : null}
        </svg>
      </div>
      {drags || (loop && !still) ? (
        <div className={styles.controls()}>
          {drags ? button("Move the text back", "chevron-left", () => push(-1)) : null}
          {loop && !still
            ? button(held ? "Play the text" : "Pause the text", held ? "play" : "pause", () =>
                setHeld(!held),
              )
            : null}
          {drags ? button("Move the text on", "chevron-right", () => push(1)) : null}
        </div>
      ) : null}
    </div>
  );
}
