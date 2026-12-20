"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { interactiveGridHomes, interactiveGridPresets } from "./presets";
import {
  type InteractiveGridLook,
  type InteractiveGridProps,
  interactiveGridColors,
  interactiveGridDefaults,
  interactiveGridStill,
  interactiveGridStyles,
} from "./styles";

/** Each effect's drawing, fetched when the effect is first shown. */
const interactiveGridEngines = {
  light: () => import("./interactive-grid-light.engine").then((engine) => engine.createLight),
  ripple: () => import("./interactive-grid-ripple.engine").then((engine) => engine.createRipple),
  turn: () => import("./interactive-grid-turn.engine").then((engine) => engine.createTurn),
  spring: () => import("./interactive-grid-spring.engine").then((engine) => engine.createSpring),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const interactiveGridLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 3],
  cellSize: [12, 120],
  dotSize: [1, 10],
  lineWidth: [0.5, 4],
  gap: [0, 0.6],
  tiltX: [-50, 50],
  tiltY: [-50, 50],
  angle: [-180, 180],
  brightness: [0.2, 2],
  speed: [0, 3],
  rippleEvery: [1, 10],
  rippleSpeed: [0.2, 3],
  rippleSize: [0.3, 3],
  rippleStrength: [0, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  clickReach: [0.2, 2],
  hold: [0, 2],
  fadeTime: [0.1, 4],
  markLength: [0.3, 1.6],
  maxAngle: [10, 90],
  delay: [0, 2],
  brush: [0, 2],
  stretch: [0, 2],
  strength: [0, 2],
  returnTime: [0.3, 4],
  swell: [0, 2],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: InteractiveGridLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one effect draws on. Each gets a canvas of its own, so none inherits another's. */
function InteractiveGridDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = interactiveGridStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, interactiveGridEngines[look.effect], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, interactiveGridColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={interactiveGridStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A grid behind its content that answers the pointer, drawn with WebGL2 in theme colours. `effect`
 * picks how: its cells light up and leave a trail, its lines bend like a net on water, its cells
 * turn to the pointer, or they are pushed along and spring back. `cell` draws squares, dots, lines,
 * other shapes or cubes, and works with every effect. A click sends a ring outward. Behind content
 * marked `data-quiet` it is softened, so text there stays readable. It stops off screen and in a
 * hidden tab; with reduced motion it holds one still frame and ignores the pointer, and without
 * WebGL2 a still CSS version shows.
 */
export function InteractiveGrid(props: InteractiveGridProps) {
  const asked: Omit<InteractiveGridProps, "preset"> = withPreset<InteractiveGridProps>(
    props,
    interactiveGridPresets,
  );
  // What is left open comes from the preset made for the effect.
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
  } = withPreset<InteractiveGridProps>(
    { ...asked, preset: interactiveGridHomes[asked.effect ?? "light"] },
    interactiveGridPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, interactiveGridDefaults, interactiveGridLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="interactive-grid"
      data-effect={look.effect}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={interactiveGridStyles().root({ className })}
    >
      <InteractiveGridDrawing
        key={look.effect}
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
