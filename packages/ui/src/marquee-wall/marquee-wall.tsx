"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { marqueeWallPresets } from "./presets";
import {
  type MarqueeWallItem,
  type MarqueeWallProps,
  marqueeWallSpeeds,
  marqueeWallStyles,
} from "./styles";

/** How each column's speed differs from its neighbours', times `variance`. */
const paces = [0.1, -0.55, 0.6, -0.3, 0.8, -0.7, 0.35, -0.1];
/** fly: rows on their way at once, and how far off they start and how near they end, in px. */
const rows = 8;
const [far, near] = [-1500, 500];
/**
 * fly: how far from the middle each row passes, in shares of the wall's height. Four rows on end
 * cover all of it, and the next four follow half a loop behind them, so no part is ever empty. A
 * row and the one just ahead of it are apart, so neither hides the other.
 */
const passes = [-38, 13, -13, 38];
/** How far the wall leans toward the pointer, in degrees. */
const leans = 9;

/**
 * fly: a row part of the way to the viewer. Far rows start further out than they pass, as distance
 * draws them toward the middle.
 */
const onItsWay = (row: number, share: number) => {
  const seen = Math.min(1, share / 0.16, (1 - share) / 0.1);
  const pass = (passes[row % 4] ?? 0) * (1.9 - 1.2 * share);
  const aside = (row + Math.floor(row / 4)) % 2 ? 3 : -3;
  return {
    transform: `translate(-50%, -50%) translate3d(${aside}%, ${pass.toFixed(2)}cqh, ${Math.round(far + (near - far) * share)}px)`,
    opacity: Math.max(0, seen).toFixed(3),
  };
};

/**
 * A leaning wall of pictures that drifts past on the diagonal or flies toward the viewer row by
 * row. It eases to a stop under the pointer and with focus inside, the tile there lifts out while
 * the others dim, and a Pause button always shows while it can move. Nothing runs off screen or in
 * a hidden tab, and with reduced motion the wall stands still.
 */
export function MarqueeWall(props: MarqueeWallProps) {
  const {
    items,
    label = "Gallery",
    mode = "drift",
    speed = "normal",
    variance = 0.45,
    followPointer = false,
    columns = 5,
    gap = 18,
    radius = 14,
    tilt = 16,
    turn = -14,
    roll = 0,
    lift = 64,
    dim = 0.35,
    edgeFade = 0.6,
    greyscale = false,
    className,
    ref,
    ...rest
  } = withPreset<MarqueeWallProps>(props, marqueeWallPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const camera = useRef<HTMLDivElement | null>(null);
  const moving = useRef<Animation[]>([]);
  const still = useStill(root);
  const onScreen = useOnScreen(root);
  // Nothing is set up before it is first seen. By then it knows whether to stand still, which it
  // can't tell on the first render of a page made on the server.
  const [seen, setSeen] = useState(false);
  if (onScreen && !seen) setSeen(true);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const styles = marqueeWallStyles({ greyscale, still });

  const wide = Math.min(8, Math.max(3, Math.round(columns)));
  const flies = mode === "fly";
  // Enough rows to fill the wall's height and show every item.
  const [fill, setFill] = useState(6);
  const high = Math.max(fill, Math.ceil(items.length / wide));
  // Which item each place shows: every line starts a few items on from the one before it, so
  // neighbours differ and every item has a place.
  const most = Math.max(1, items.length);
  const step = Math.max(3, Math.ceil(most / (flies ? rows : wide)));
  const itemAt = (line: number, at: number) => (at + line * (step % most || 1)) % most;

  useLayoutEffect(() => {
    const box = camera.current;
    if (!box || !seen || still || typeof box.animate !== "function") return;
    const ambient = tokenMs(box, "--duration-ambient", 12000);
    const each = ambient / marqueeWallSpeeds[speed];
    const started: Animation[] = [];
    const play = (line: Element, frames: Keyframe[], duration: number, share: number) => {
      const animation = line.animate(frames, { duration, iterations: Number.POSITIVE_INFINITY });
      animation.currentTime = duration * share;
      animation.pause();
      started.push(animation);
    };
    const lines = box.querySelectorAll("[data-line]");
    if (flies) {
      const steps = [0, 0.16, 0.9, 1];
      for (const [row, line] of lines.entries())
        play(
          line,
          steps.map((offset) => ({ offset, ...onItsWay(row, offset) })),
          each * rows * 0.32,
          row / rows,
        );
    } else {
      for (const [at, line] of lines.entries()) {
        const pace = 1 + (paces[(at % wide) % paces.length] ?? 0) * variance * 0.6;
        play(
          line,
          [{ transform: "translateY(0)" }, { transform: "translateY(-50%)" }],
          (each * high) / pace,
          ((at % wide) * 0.37) % 1,
        );
      }
      const slide = box.firstElementChild;
      // The sideways part of the diagonal, a good deal slower than the way up.
      if (slide) {
        const back = getComputedStyle(root.current ?? box).direction === "rtl";
        const ends = [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }];
        play(slide, back ? ends.reverse() : ends, each * wide * 1.3, 0.1);
      }
    }
    moving.current = started;
    return () => {
      moving.current = [];
      for (const animation of started) animation.cancel();
    };
  }, [seen, still, flies, speed, variance, wide, high, items.length]);

  useEffect(() => {
    const box = root.current;
    if (!box || flies || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      const tall =
        (camera.current?.querySelector<HTMLElement>("[data-tile]")?.offsetHeight ?? 0) + gap;
      if (tall > gap) setFill(Math.max(6, Math.ceil((box.offsetHeight * 1.5) / tall)));
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [flies, gap]);

  const goes = !still && !paused && onScreen && !held.pointer && !held.focus;
  // It eases up to its speed and down from it. Out of sight it just stops.
  const rate = useRef(0);
  useEffect(() => {
    const playing = moving.current;
    if (!onScreen) {
      rate.current = 0;
      for (const animation of playing) animation.pause();
      return;
    }
    const wanted = goes ? 1 : 0;
    if (goes) for (const animation of playing) animation.play();
    const time = tokenMs(root.current, "--duration-slower", 480);
    const from = rate.current;
    let start = 0;
    let frame = requestAnimationFrame(function ease(now) {
      start ||= now;
      const share = Math.min(1, (now - start) / time);
      rate.current = from + (wanted - from) * share;
      for (const animation of playing) animation.playbackRate = rate.current;
      if (share < 1) frame = requestAnimationFrame(ease);
      else if (!wanted) for (const animation of playing) animation.pause();
    });
    return () => cancelAnimationFrame(frame);
  }, [goes, onScreen, flies, speed, variance, wide, high, items.length, still]);

  /** Moves the wall until a tile that took focus is in the middle of it. */
  const bring = (tile: HTMLElement) => {
    const line = tile.closest<HTMLElement>("[data-line]");
    if (!line || still) return;
    const at = [...line.children].indexOf(tile);
    const moves: { animation: Animation; to: number }[] = [];
    const toward = (element: Element | null, share: (now: number) => number) => {
      const animation = moving.current.find(
        ({ effect }) => (effect as KeyframeEffect | null)?.target === element,
      );
      const long = Number(animation?.effect?.getTiming().duration);
      if (!animation || !long) return;
      const now = (Number(animation.currentTime ?? 0) / long) % 1;
      const way = share(now) - now;
      moves.push({
        animation,
        // The shorter way round, so the wall never spins past.
        to: (now + way - Math.round(way) + 1) * long,
      });
    };
    if (flies) {
      // Every row keeps its place behind the others.
      // The tile comes to the middle, as the ends of a row this near are out of the wall.
      line.style.translate = `${line.offsetWidth / 2 - tile.offsetLeft - tile.offsetWidth / 2}px 0`;
      const lines = [...(camera.current?.querySelectorAll("[data-line]") ?? [])];
      const own = lines.indexOf(line);
      for (const [row, other] of lines.entries())
        toward(other, () => (0.75 + (row - own) / rows + 1) % 1);
    } else {
      const slide = line.parentElement;
      const column = slide ? [...slide.children].indexOf(line) : 0;
      toward(line, () => (at + 0.5) / high - 0.5);
      toward(slide, () => (column + 0.5) / wide - 0.5);
    }
    const from = moves.map(({ animation }) => Number(animation.currentTime ?? 0));
    const time = tokenMs(root.current, "--duration-slow", 320);
    let start = 0;
    requestAnimationFrame(function step(now) {
      start ||= now;
      const share = Math.min(1, (now - start) / time);
      const eased = 1 - (1 - share) ** 3;
      for (const [i, { animation, to }] of moves.entries()) {
        const long = Number(animation.effect?.getTiming().duration);
        const begin = (from[i] ?? 0) % long;
        const by = to - long - begin;
        animation.currentTime = begin + long + (by - Math.round(by / long) * long) * eased;
      }
      if (share < 1) requestAnimationFrame(step);
    });
  };

  // The lean toward the pointer, a little behind it.
  const follow = useRef({ x: 0, y: 0, toX: 0, toY: 0, frame: 0 }).current;
  const lean = (toX: number, toY: number) => {
    Object.assign(follow, { toX, toY });
    if (follow.frame) return;
    const step = () => {
      follow.x += (follow.toX - follow.x) * 0.09;
      follow.y += (follow.toY - follow.y) * 0.09;
      const rests = Math.abs(follow.toX - follow.x) + Math.abs(follow.toY - follow.y) < 0.004;
      camera.current?.style.setProperty("--wall-x", `${(-follow.y * leans).toFixed(2)}deg`);
      camera.current?.style.setProperty("--wall-y", `${(follow.x * leans).toFixed(2)}deg`);
      follow.frame = rests ? 0 : requestAnimationFrame(step);
    };
    follow.frame = requestAnimationFrame(step);
  };
  const leaning = followPointer && !still;
  useEffect(() => {
    if (leaning) return () => cancelAnimationFrame(follow.frame);
    follow.frame = 0;
    Object.assign(follow, { x: 0, y: 0 });
    camera.current?.style.removeProperty("--wall-x");
    camera.current?.style.removeProperty("--wall-y");
  }, [leaning]);

  const told = new Set<number>();
  const tile = (line: number, at: number, first: boolean, key: string) => {
    const which = itemAt(line, at);
    const item = items[which] as MarqueeWallItem;
    // The first tile of each item is the one that is read and focused; the rest are copies.
    const real = first && !told.has(which);
    if (real) told.add(which);
    const inside = item.content ?? (
      <img
        src={item.src}
        alt={real ? item.alt : ""}
        draggable={false}
        decoding="async"
        className={styles.image()}
      />
    );
    const shared = {
      "data-tile": "",
      "aria-hidden": real ? undefined : (true as const),
      className: styles.tile(),
      style: {
        width: "var(--wall-tile)",
        aspectRatio: "4 / 3",
        marginBottom: flies ? undefined : gap,
      },
    };
    return item.href ? (
      <a
        key={key}
        {...shared}
        href={item.href}
        aria-label={real ? item.alt : undefined}
        tabIndex={real ? undefined : -1}
        draggable={false}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) bring(event.currentTarget);
        }}
      >
        {inside}
      </a>
    ) : (
      <span key={key} {...shared}>
        {inside}
      </span>
    );
  };
  const count = (many: number) => Array.from({ length: many }, (_, at) => at);
  const faded = Math.min(1, Math.max(0, edgeFade)) * 36;
  const soft = `transparent, black ${faded.toFixed(1)}%, black ${(100 - faded).toFixed(1)}%, transparent`;

  return (
    // biome-ignore lint/a11y/useSemanticElements: a wall of pictures isn't a form fieldset
    <div
      role="group"
      aria-label={label}
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="marquee-wall"
      data-mode={mode}
      data-playing={goes ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onPointerEnter={(event) => {
        rest.onPointerEnter?.(event);
        if (event.pointerType !== "touch") setHeld((was) => ({ ...was, pointer: true }));
      }}
      onPointerLeave={(event) => {
        rest.onPointerLeave?.(event);
        setHeld((was) => ({ ...was, pointer: false }));
        if (leaning) lean(0, 0);
      }}
      onPointerMove={(event) => {
        rest.onPointerMove?.(event);
        if (!leaning || event.pointerType === "touch") return;
        const box = event.currentTarget.getBoundingClientRect();
        lean(
          ((event.clientX - box.left) / box.width) * 2 - 1,
          ((event.clientY - box.top) / box.height) * 2 - 1,
        );
      }}
      // Focus holds it, but not on the pause button, which the person is using.
      onFocus={(event) => {
        rest.onFocus?.(event);
        setHeld((was) => ({
          ...was,
          focus: event.target.matches("[data-tile]:focus-visible"),
        }));
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget))
          setHeld((was) => ({ ...was, focus: false }));
        event.target.closest<HTMLElement>("[data-line]")?.style.removeProperty("translate");
      }}
    >
      <div
        className={styles.stage()}
        style={
          faded
            ? {
                maskImage: `linear-gradient(to right, ${soft}), linear-gradient(to bottom, ${soft})`,
              }
            : undefined
        }
      >
        <div
          ref={camera}
          className={styles.camera()}
          style={
            {
              "--wall-tile": `max(120px, calc((132cqw - ${gap * (wide - 1)}px) / ${wide}))`,
              "--wall-radius": `${radius}px`,
              "--wall-dim": 1 - Math.min(1, Math.max(0, dim)),
              // Out of the wall toward the viewer; a flying row is flat, so there it only grows.
              "--wall-lift": flies ? `scale(${1 + lift / 640})` : `translateZ(${lift}px)`,
              transform: `rotateX(calc(${tilt}deg + var(--wall-x, 0deg))) rotateY(calc(${turn}deg * var(--wall-side) + var(--wall-y, 0deg))) rotateZ(calc(${roll}deg * var(--wall-side)))`,
            } as CSSProperties
          }
        >
          {flies ? (
            count(rows).map((row) => (
              <div
                key={row}
                data-line=""
                className={styles.row()}
                style={{ gap, ...onItsWay(row, row / rows) }}
              >
                {/* Far off a row looks half as wide, so it goes on past both ends of the wall. */}
                {count(wide * 2).map((at) => {
                  const own = at - Math.floor(wide / 2);
                  return tile(row, own + most * wide, own >= 0 && own < wide, `${row} ${at}`);
                })}
              </div>
            ))
          ) : (
            <div className={styles.slide()}>
              {[false, true].flatMap((second) =>
                count(wide).map((column) => (
                  <div
                    key={`${second} ${column}`}
                    data-line=""
                    className={styles.column()}
                    style={{
                      paddingRight: gap,
                      // Where it stands with nothing moving, so no two columns line up.
                      transform: `translateY(${(((column * 0.37) % 1) * -50).toFixed(1)}%)`,
                    }}
                  >
                    {[false, true].flatMap((again) =>
                      count(high).map((at) =>
                        // The real one is the copy that can come to the middle of the wall.
                        tile(
                          column,
                          at,
                          again === at + 0.5 < high / 2 && second === column + 0.5 < wide / 2,
                          `${again} ${at}`,
                        ),
                      ),
                    )}
                  </div>
                )),
              )}
            </div>
          )}
        </div>
      </div>
      {still ? null : (
        <div className={styles.pause()}>
          <Button
            variant="outline"
            size="icon"
            aria-label={paused ? "Play" : "Pause"}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? "play" : "pause"} fill="currentColor" />
          </Button>
        </div>
      )}
    </div>
  );
}
