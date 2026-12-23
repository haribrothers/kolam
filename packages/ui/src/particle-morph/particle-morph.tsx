"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStage } from "../../lib/scene-3d/stage";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import type { ParticleShared } from "./particle-morph.engine";
import { addressOf, markupOf, type Subject } from "./picture";
import { particleMorphPresets } from "./presets";
import { lampShape, lotusShape } from "./shapes";
import {
  type ParticleLook,
  type ParticleMorphProps,
  type ParticleShape,
  particleDefaults,
  particleLimits,
  particleMorphStyles,
} from "./styles";

/** A pointer moves this far before a press is no click, in px. */
const slop = 8;
const own = [lotusShape, lampShape] as const;

/** The finished shape in still dots, drawn again when its size or the theme changes. */
function Still({
  subject,
  look,
  className,
}: {
  subject: Subject;
  look: ParticleLook;
  className: string;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { count, size, mark, blend, color, highlightColor } = look;
  const { text, font, shape, density } = subject;
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let turn = 0;
    const draw = async () => {
      turn += 1;
      const mine = turn;
      const [{ drawStill }, { readQuietColors }] = await Promise.all([
        import("./still"),
        import("../../system/quiet-zone"),
      ]);
      const css = [color, highlightColor].map(tokenColor);
      const read = readQuietColors(node, css)?.map((rgb) => `rgb(${rgb.slice(0, 3).join(" ")})`);
      if (mine !== turn) return;
      await drawStill(
        node,
        { text, font, shape, density },
        { count, size, mark, blend },
        [read?.[0] ?? "currentColor", read?.[1] ?? "currentColor"],
        () => mine === turn,
      ).catch(() => {});
    };
    void draw();
    const sizes = new ResizeObserver(() => void draw());
    sizes.observe(node);
    let unwatch = () => {};
    let left = false;
    void import("../../lib/scene-3d/stage").then(({ watchTheme }) => {
      if (!left) unwatch = watchTheme(node, () => void draw());
    });
    return () => {
      turn += 1;
      left = true;
      sizes.disconnect();
      unwatch();
    };
  }, [text, font, shape, density, count, size, mark, blend, color, highlightColor]);
  return <canvas ref={canvas} className={className} />;
}

/**
 * Particles that gather into a shape or a short word when it comes into view, stream on to the
 * next shape, part around the pointer and burst where they are clicked. At rest they drift by less
 * than a pixel. With reduced motion, without WebGL2 and when the drawing context is lost it is the
 * finished shape in still dots.
 */
export function ParticleMorph(props: ParticleMorphProps) {
  const {
    label,
    source = "shape",
    shape,
    shapes,
    text = "Kolam",
    active,
    onActiveChange,
    className,
    ref,
    ...rest
  } = withPreset<ParticleMorphProps>(props, particleMorphPresets);
  const { look, others } = splitLook(rest, particleDefaults, particleLimits);
  const root = useRef<HTMLDivElement | null>(null);
  const area = useRef<HTMLDivElement | null>(null);
  const drawings = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const seen = useOnScreen(root, 0.35);
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [counted, setCounted] = useState(0);
  const hint = useId();

  const spells = source === "text";
  const all: readonly ParticleShape[] = shapes?.length ? shapes : shape ? [shape] : own;
  const index = (((active ?? counted) % all.length) + all.length) % all.length;
  const many = !spells && all.length > 1;

  // What the page knows only once it is there: the font, elements as markup, and the pointer.
  const [page, setPage] = useState({ live: false, font: "", coarse: false, marks: "[]" });
  useLayoutEffect(() => {
    const node = area.current;
    if (!node) return;
    const { fontFamily } = getComputedStyle(node);
    const marks = JSON.stringify(
      [...(drawings.current?.children ?? [])].map((box) => {
        const drawing = box.querySelector("svg");
        return drawing ? markupOf(drawing) : "";
      }),
    );
    const coarse =
      typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches === true;
    const next = { live: true, font: `700 1px ${fontFamily}`, coarse, marks };
    setPage((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  });
  const marks = JSON.parse(page.marks) as string[];
  const one = all[index];
  const subject: Subject = {
    text: spells ? text : "",
    font: page.font,
    shape: spells ? "" : typeof one === "string" ? one : (marks[index] ?? ""),
    density: look.density,
  };
  const drawn: ParticleLook = {
    ...look,
    count: Math.round(page.coarse ? look.count / 2 : look.count),
  };

  const shared = useRef<ParticleShared>({ pointer: undefined }).current;
  const { layer, state, onScreen, wake } = useStage(
    root,
    () => import("./particle-morph.engine").then((engine) => engine.createParticles),
    { settings: { ...drawn, subject, run, paused }, shared, on: !still && page.live },
  );
  const ready = state === "ready";
  // They wait until the shape is well in view, so nobody misses them gather.
  useEffect(() => {
    if (ready && seen) setRun((was) => was || 1);
  }, [ready, seen]);
  useEffect(() => {
    if (!paused) wake();
  }, [paused, wake]);

  const step = useRef(() => {});
  step.current = () => {
    const next = (index + 1) % all.length;
    setCounted(next);
    onActiveChange?.(next);
  };
  const plays = many && look.autoplay > 0 && !paused && ready && onScreen && run > 0;
  useEffect(() => {
    if (!plays) return;
    const timer = window.setInterval(() => step.current(), look.autoplay * 1000);
    return () => window.clearInterval(timer);
  }, [plays, look.autoplay]);

  const press = useRef<{ id: number; x: number; y: number } | undefined>(undefined);
  const local = (event: PointerEvent<HTMLDivElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - left - width / 2, y: event.clientY - top - height / 2 };
  };
  const leave = () => {
    shared.pointer = undefined;
    press.current = undefined;
    wake();
  };

  const live = ready && !still;
  const stands = still || state === "failed";
  const styles = particleMorphStyles({ live, ready: live });
  const spare = one as ReactElement | string | undefined;
  return (
    <div
      {...others}
      ref={shareRef(root, ref)}
      data-slot="particle-morph"
      data-still={stands ? "" : undefined}
      data-active={many ? index : undefined}
      className={styles.root({ className })}
    >
      <div
        ref={area}
        role="img"
        aria-label={label ?? (spells ? text : "A shape made of dots")}
        aria-describedby={live ? hint : undefined}
        tabIndex={stands ? undefined : 0}
        className={styles.stage()}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          if (!live || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          shared.burst?.();
        }}
        onPointerDown={(event) => {
          if (event.button === 0)
            press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          if (!live) return;
          shared.pointer = local(event);
          wake();
        }}
        onPointerUp={(event) => {
          const from = press.current;
          press.current = undefined;
          if (live && from?.id === event.pointerId) {
            const moved = Math.hypot(event.clientX - from.x, event.clientY - from.y);
            const { x, y } = local(event);
            if (moved < slop) shared.burst?.(x, y);
          }
          // A finger that is lifted points at nothing.
          if (event.pointerType === "touch") leave();
        }}
        onPointerLeave={leave}
        onPointerCancel={leave}
      >
        {page.live ? null : spells ? (
          <span
            aria-hidden="true"
            className={styles.plain()}
            style={{ color: tokenColor(look.color) }}
          >
            {text}
          </span>
        ) : typeof spare === "string" ? (
          <span
            aria-hidden="true"
            className={styles.plain()}
            style={{
              background: tokenColor(look.color),
              maskImage: `url("${addressOf(spare)}")`,
            }}
          />
        ) : null}
        {page.live && stands ? (
          <Still subject={subject} look={drawn} className={styles.still()} />
        ) : null}
        <div ref={layer} data-part="canvas" data-state={state} className={styles.canvas()} />
      </div>
      {/* Drawings given as elements, laid out where nobody sees them so their styles can be read. */}
      {!spells && all.some((each) => typeof each !== "string") ? (
        <div ref={drawings} aria-hidden="true" inert className="sr-only">
          {all.map((each, at) => (
            <span key={at}>{typeof each === "string" ? null : each}</span>
          ))}
        </div>
      ) : null}
      <p id={hint} hidden>
        Press Enter to burst it apart.
      </p>
      {stands && !many ? null : (
        <div className={styles.controls()}>
          {stands || (look.drift === 0 && !(many && look.autoplay > 0)) ? null : (
            <Button
              variant="outline"
              size="icon"
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? "play" : "pause"} fill="currentColor" />
            </Button>
          )}
          {stands ? null : (
            <Button variant="outline" onClick={() => setRun((was) => was + 1)}>
              Play again
            </Button>
          )}
          {many ? (
            <Button variant="outline" onClick={() => step.current()}>
              Next shape
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
