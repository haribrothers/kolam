"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { rippleLinesHomes, rippleLinesPresets } from "./presets";
import {
  type RippleLinesLook,
  type RippleLinesProps,
  rippleLinesColors,
  rippleLinesDefaults,
  rippleLinesStill,
  rippleLinesStyles,
} from "./styles";

/** Each mode's drawing, fetched when the mode is first shown. */
const rippleLinesEngines = {
  swell: () => import("./ripple-lines-swell.engine").then((engine) => engine.createSwell),
  float: () => import("./ripple-lines-float.engine").then((engine) => engine.createFloat),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const rippleLinesLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 3],
  lines: [10, 160],
  lineWidth: [0.5, 4],
  bands: [1, 3],
  linesEach: [2, 24],
  lineGap: [2, 24],
  angle: [-180, 180],
  waveHeight: [0, 2],
  waveSize: [0.4, 3],
  twist: [0, 2],
  spread: [0, 2],
  tilt: [-45, 45],
  lean: [0, 2],
  highlightWidth: [0.3, 3],
  brightness: [0.2, 2],
  speed: [0, 3],
  colorSpeed: [0, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  bendStrength: [-2, 2],
  returnTime: [0.2, 4],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: RippleLinesLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one mode draws on. Each gets a canvas of its own, so none inherits another's. */
function RippleLinesDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = rippleLinesStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, rippleLinesEngines[look.mode], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, rippleLinesColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={rippleLinesStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Fine lines behind its content, drawn with WebGL2 in theme colours. `mode` picks one of two: lines
 * side by side over the whole box that bend together with a band of light running through them, or
 * a few ribbons of lines that turn over and cross in an empty box. Turn `highlight` down and the
 * first is a hanging curtain of threads. The lines move with the pointer and swing back, and a
 * click sends a ring or a curl through them. Behind content marked `data-quiet` they are softened,
 * so text there stays readable. It stops off screen and in a hidden tab; with reduced motion it
 * holds one still frame, and without WebGL2 a still CSS version shows.
 */
export function RippleLines(props: RippleLinesProps) {
  const asked: Omit<RippleLinesProps, "preset"> = withPreset<RippleLinesProps>(
    props,
    rippleLinesPresets,
  );
  // What is left open comes from the preset made for the mode.
  const {
    paused = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset<RippleLinesProps>(
    { ...asked, preset: rippleLinesHomes[asked.mode ?? "swell"] },
    rippleLinesPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, rippleLinesDefaults, rippleLinesLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="ripple-lines"
      data-lines={look.mode}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={rippleLinesStyles().root({ className })}
    >
      <RippleLinesDrawing
        key={look.mode}
        box={own}
        look={look}
        quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
        onScreen={onScreen}
        still={still}
        paused={paused}
      />
      {children}
    </div>
  );
}
