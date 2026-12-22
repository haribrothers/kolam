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
import { type Over, weave, withinRound } from "../../system/path-weave";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { graphemesOf, withFonts } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { textAlongPathPresets } from "./presets";
import {
  type TextAlongPathProps,
  textAlongPathLines,
  textAlongPathSpeeds,
  textAlongPathStyles,
} from "./styles";

/** The path laid out at the size it is drawn, in px. */
interface Layout {
  path: string;
  /** How big the drawing is, with room for the letters around the path. */
  width: number;
  height: number;
  /** The font size, the path's length, and how far apart the copies of the text start. */
  size: number;
  length: number;
  every: number;
  copies: number;
  /** What fits on the path, and how long it is there. */
  shown: string;
  run: number;
  /** The stretches that pass over another where the path crosses itself. */
  overs: Over[];
}

/** How wide a strand is and the space beside it where it passes over, in em. */
const bandWidth = 1.55;
const bareWidth = 1.2;
const besideIt = 0.16;

/** How light a colour is, 0 to 1, whatever way it is written. */
function lightOf(color: string, on: Element): number {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  const probe = document.createElement("span");
  probe.style.color = color;
  on.append(probe);
  pen.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  pen.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = Array.from(pen.getImageData(0, 0, 1, 1).data, (part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The first colour that reads at 4.5:1 on the band: the text's own while it does. */
function inkOn(band: string, on: Element): string | undefined {
  const ground = lightOf(band, on) + 0.05;
  return ["currentColor", "var(--foreground)", "var(--background)", "white", "black"].find(
    (ink) => {
      const share = (lightOf(ink, on) + 0.05) / ground;
      return Math.max(share, 1 / share) >= 4.5;
    },
  );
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
  const drawn = useRef<SVGPathElement | null>(null);
  const measured = useRef<SVGTextElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [held, setHeld] = useState(false);
  const [layout, setLayout] = useState<Layout>();
  const [ink, setInk] = useState<string>();
  const line = textAlongPathLines[path as keyof typeof textAlongPathLines] ?? path;
  const strand = band ? bandWidth : bareWidth;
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
      if (!width || !box.width) return;
      // Room of one em all round.
      const scale = Math.max(font, width - font * 2) / box.width;
      const corner = [box.x - font / scale, box.y - font / scale] as const;
      const { path, length, overs, second } = weave(way, {
        scale,
        corner,
        size: font,
        band: strand * font,
        gap: besideIt * font,
      });
      words.style.fontSize = `${font}px`;
      const lengthOf = (value: string) => {
        words.textContent = value;
        return words.getComputedTextLength();
      };
      let shown = text;
      if (lengthOf(text) > length) {
        if (!warned && process.env.NODE_ENV !== "production")
          console.warn(`TextAlongPath: "${text}" is longer than its path, so it is cut short.`);
        warned = true;
        const letters = graphemesOf(text.trimEnd());
        while (letters.length > 1 && lengthOf(`${letters.join("")}…`) > length * 0.98)
          letters.pop();
        shown = `${letters.join("").trimEnd()}…`;
      }
      const run = lengthOf(shown);
      words.textContent = "";
      let copies = repeat ? Math.max(1, Math.floor(length / (run || 1))) : 1;
      // Two loops the same length take the same number each, so the text meets itself on both.
      if (second && copies > 1) copies -= copies % 2;
      setLayout({
        path,
        width: box.width * scale + font * 2,
        height: box.height * scale + font * 2,
        size: font,
        length,
        every: length / copies,
        copies,
        shown,
        run,
        overs,
      });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(node);
    const stop = withFonts(measure);
    return () => {
      stop();
      sizes.disconnect();
    };
  }, [text, line, repeat, strand]);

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
    const { at: gone } = motion.current;
    const shift = withinRound(gone, every);
    // Along the whole path, and the same letters on each stretch that passes over: there, the first
    // copy is the one that just reaches into it.
    art.current.querySelectorAll("[data-words]").forEach((words, place) => {
      const from = place ? (now.overs[place - 1]?.from ?? 0) : 0;
      const first = place ? Math.ceil((from - now.run - shift) / every) : -1;
      words.querySelectorAll("textPath").forEach((copy, at) => {
        copy.setAttribute("startOffset", (shift + (first + at) * every - from).toFixed(3));
      });
    });
    // What the slider tells: how far along the path the text starts.
    const share = Math.round((withinRound(gone, length) / length) * 100);
    const slider = art.current.closest("[role=slider]");
    slider?.setAttribute("aria-valuenow", String(share % 100));
  };
  useLayoutEffect(place, [layout]);

  const moves = loop && !held && !still;
  const [thrown, setThrown] = useState(0);
  const toss = () => setThrown((count) => count + 1);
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
    const [way, now, box] = [drawn.current, layout, art.current?.getBoundingClientRect()];
    if (!way || !now || !box) return 0;
    const x = ((event.clientX - box.left) / box.width) * now.width;
    const y = ((event.clientY - box.top) / box.height) * now.height;
    let [best, least] = [near ?? 0, Number.POSITIVE_INFINITY];
    const reach = near === undefined ? now.length / 2 : now.length * 0.08;
    for (let step = -60; step <= 60; step += 1) {
      const spot = (near ?? now.length / 2) + (step / 60) * reach;
      const point = way.getPointAtLength(withinRound(spot, now.length));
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
    toss();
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
    toss();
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
  const { width, height } = layout ?? { width: 32, height: 32 };
  const size = layout?.size ?? 0;
  const woven = Boolean(layout?.overs.length);
  /** Copies of the text along one of the paths. */
  const letters = (way: string, copies: number) => (
    <text
      xmlSpace="preserve"
      data-words=""
      style={{ fontSize: size, fill: band ? ink : undefined }}
    >
      {Array.from({ length: copies }, (_, copy) => (
        <textPath key={copy} href={`#${way}`}>
          {/* Set down by a part of a letter, so the path runs through the middle of each. */}
          <tspan dy=".34em">{layout?.shown}</tspan>
        </textPath>
      ))}
    </text>
  );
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
          viewBox={`0 0 ${width} ${height}`}
          fill="currentColor"
          className={styles.art()}
        >
          {/* The path as it was given, only measured. */}
          <path ref={curve} d={line} fill="none" data-line="" />
          <g mask={woven ? `url(#${id}-under)` : undefined}>
            <path
              ref={drawn}
              id={id}
              d={layout?.path}
              fill="none"
              stroke={band ? tokenColor(bandColor) : "none"}
              strokeWidth={size * strand}
              strokeLinecap="round"
              data-band={band ? "" : undefined}
              className={styles.band()}
            />
            {layout ? letters(id, layout.copies + 1) : null}
          </g>
          <text ref={measured} visibility="hidden" xmlSpace="preserve" />
          {layout && woven ? (
            <>
              {/* Cut out of everything below, so the gap shows whatever the page has behind it. */}
              <mask id={`${id}-under`} maskUnits="userSpaceOnUse">
                <rect width={width} height={height} fill="white" />
                {layout.overs.map((over) => (
                  <g key={over.line} fill="none" stroke="black">
                    {/* With no band to go under, the letters below fade out before they get there. */}
                    {(band ? [0] : [0, 0.4, 0.8, 1.2]).map((more) => (
                      <path
                        key={more}
                        d={over.cut}
                        strokeOpacity={more ? 0.45 : 1}
                        strokeWidth={size * (strand + besideIt * 2 + more)}
                      />
                    ))}
                  </g>
                ))}
              </mask>
              {band
                ? layout.overs.map((over) => (
                    <path
                      key={over.line}
                      d={over.band}
                      fill="none"
                      stroke={tokenColor(bandColor)}
                      strokeWidth={size * strand}
                      className={styles.band()}
                    />
                  ))
                : null}
              {layout.overs.map((over, at) => (
                <g key={over.line} data-over="">
                  <mask id={`${id}-over${at}`} maskUnits="userSpaceOnUse">
                    <path
                      d={over.band}
                      fill="none"
                      stroke="white"
                      strokeWidth={size * (strand + besideIt * 2)}
                    />
                  </mask>
                  <path id={`${id}-${at}`} d={over.line} fill="none" />
                  <g mask={`url(#${id}-over${at})`}>
                    {letters(
                      `${id}-${at}`,
                      Math.ceil((over.length + layout.run) / layout.every) + 1,
                    )}
                  </g>
                </g>
              ))}
            </>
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
