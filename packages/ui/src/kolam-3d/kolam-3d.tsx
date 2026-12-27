"use client";

import {
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flatPath, kolamLine } from "../../lib/kolam-ribbon/line";
import { ribbonShape } from "../../lib/kolam-ribbon/ribbon";
import { useStage } from "../../lib/scene-3d/stage";
import { useTurn } from "../../lib/scene-3d/turn";
import { TurnButtons } from "../../lib/scene-3d/turn-buttons";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { kolam3DPresets } from "./presets";
import {
  type Kolam3DLook,
  type Kolam3DProps,
  kolam3DDefaults,
  kolam3DLimits,
  kolam3DStyles,
} from "./styles";

const degrees = Math.PI / 180;
const names = { sikku: "Sikku kolam", lotus: "Lotus kolam", wave: "Wave kolam" } as const;
/** Half the box the flat kolam is drawn in. */
const box = 120;

/** The kolam as a flat drawing, with a gap where the line goes under itself. */
function Flat({
  look,
  waits,
  className,
}: {
  look: Kolam3DLook;
  /** Only the dots show: the line is about to be drawn. */
  waits: boolean;
  className: string;
}) {
  const { pattern, width, thickness, lift, dots, lineColor, dotColor, tilt } = look;
  const { line, path, band } = useMemo(() => {
    const line = kolamLine(pattern, 800);
    const band = ribbonShape(line, { width, thickness, lift }).width;
    return { line, band, path: flatPath(line, band * 0.95, box) };
  }, [pattern, width, thickness, lift]);
  const [wide, tall] = line.reach.map((reach) => (reach + band) * box) as [number, number];
  return (
    <svg
      aria-hidden="true"
      viewBox={`${-wide} ${-tall} ${wide * 2} ${tall * 2}`}
      className={className}
      // Laid back as the ribbon is, so one takes the other's place without a jump.
      style={{ transform: `perspective(60rem) rotateX(${tilt}deg)` }}
    >
      {dots
        ? Array.from({ length: line.dots.length / 2 }, (_, i) => i * 2).map((i) => (
            <circle
              key={i}
              cx={((line.dots[i] ?? 0) * box).toFixed(1)}
              // The page's y goes down, and the kolam's goes up.
              cy={(-(line.dots[i + 1] ?? 0) * box).toFixed(1)}
              r={(line.pitch * 0.085 * box).toFixed(2)}
              fill={tokenColor(dotColor)}
            />
          ))
        : null}
      <path
        d={path}
        transform="scale(1 -1)"
        fill="none"
        visibility={waits ? "hidden" : undefined}
        stroke={tokenColor(lineColor)}
        strokeWidth={(band * box).toFixed(2)}
      />
    </svg>
  );
}

/**
 * A kolam as one unbroken ribbon in 3D. When it first comes into view the line is drawn over its
 * pulli dots, passing over and under itself, and then it turns slowly. A drag turns it and runs on
 * when it is thrown; the arrow keys and the buttons turn it too. With reduced motion, without
 * WebGL2 and when the drawing context is lost it is the flat kolam.
 */
export function Kolam3D(props: Kolam3DProps) {
  const { label, className, ref, ...rest } = withPreset<Kolam3DProps>(props, kolam3DPresets);
  const { look, others } = splitLook(rest, kolam3DDefaults, kolam3DLimits);
  const root = useRef<HTMLDivElement | null>(null);
  const area = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const seen = useOnScreen(root, 0.35);
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const hint = useId();
  const wake = useRef(() => {});
  const plays = look.turn !== "still";

  const { turn, pointer, keys, step } = useTurn(
    root,
    {
      perPixel: () => 2.6 / Math.max(240, area.current?.clientWidth ?? 480),
      limits: [Math.min(0, look.tilt - 76) * degrees, look.tilt * degrees],
      drift: look.turn === "slow" && !paused && !still && run > 0 ? 0.22 : 0,
      draggable: !still,
    },
    { wake: () => wake.current() },
  );
  const shared = useRef({ turn }).current;
  const {
    layer,
    state,
    wake: draw,
  } = useStage(root, () => import("./kolam-3d.engine").then((engine) => engine.createKolam), {
    settings: { ...look, run, paused },
    shared,
    on: !still,
  });
  wake.current = draw;
  const ready = state === "ready";
  // The line waits until it is seen, and is drawn again for another pattern.
  const drawnFor = useRef("");
  useEffect(() => {
    if (!ready || !seen || drawnFor.current === look.pattern) return;
    drawnFor.current = look.pattern;
    setRun((count) => count + 1);
  }, [ready, seen, look.pattern]);
  useEffect(() => {
    if (!ready) drawnFor.current = "";
  }, [ready]);
  useEffect(() => {
    if (plays && !paused) draw();
  }, [plays, paused, draw]);

  // Without script the whole kolam shows; with it, its dots wait for the line.
  const [live, setLive] = useState(false);
  useLayoutEffect(() => setLive(true), []);

  // The flat kolam can't be turned, so what turns it goes.
  const flat = still || state === "failed";
  const styles = kolam3DStyles({ drag: !flat, ready });
  return (
    <div
      {...others}
      ref={shareRef(root, ref)}
      data-slot="kolam-3d"
      data-still={still ? "" : undefined}
      data-fallback={state === "failed" ? "" : undefined}
      className={styles.root({ className })}
    >
      <div
        ref={area}
        role="img"
        aria-label={label ?? names[look.pattern]}
        aria-describedby={flat ? undefined : hint}
        tabIndex={flat ? undefined : 0}
        className={styles.stage()}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          if (!flat) keys(event);
        }}
        {...pointer}
      >
        <Flat look={look} waits={live && look.intro && !flat} className={styles.flat()} />
        <div ref={layer} data-part="canvas" data-state={state} className={styles.canvas()} />
      </div>
      <p id={hint} hidden>
        Turn it with the arrow keys.
      </p>
      {flat ? null : (
        <TurnButtons onTurn={step} left="Rotate left" right="Rotate right">
          {plays ? (
            <Button
              variant="outline"
              size="icon"
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? "play" : "pause"} fill="currentColor" />
            </Button>
          ) : null}
        </TurnButtons>
      )}
    </div>
  );
}
