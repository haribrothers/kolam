"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { perspectiveGridHomes, perspectiveGridPresets } from "./presets";
import {
  type PerspectiveGridLook,
  type PerspectiveGridProps,
  perspectiveGridColors,
  perspectiveGridDefaults,
  perspectiveGridStill,
  perspectiveGridStyles,
} from "./styles";

/** Each shape's drawing, fetched when the shape is first shown. */
const perspectiveGridEngines = {
  floor: () => import("./perspective-grid-floor.engine").then((engine) => engine.createFloor),
  room: () => import("./perspective-grid-room.engine").then((engine) => engine.createRoom),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const perspectiveGridLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 3],
  cells: [4, 40],
  lineWidth: [0.5, 4],
  horizon: [10, 80],
  depth: [0.3, 3],
  lean: [0, 2],
  brightness: [0.2, 2],
  speed: [0, 3],
  scanTime: [1, 10],
  scanPause: [0, 10],
  scanWidth: [0.2, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: PerspectiveGridLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one shape draws on. Each gets a canvas of its own, so none inherits another's. */
function PerspectiveGridDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = perspectiveGridStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, perspectiveGridEngines[look.shape], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, perspectiveGridColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={perspectiveGridStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A grid in perspective behind its content, drawn with WebGL2 in theme colours. `shape` picks one of
 * two: a floor that runs to a glowing horizon and moves slowly toward the viewer, or a long, dark
 * room seen from inside. `scan` sends light through it. The grid lights up under the pointer, and a
 * click sends a ring of light over it from there. Behind content marked `data-quiet` it is softened,
 * so text there stays readable. It stops off screen and in a hidden tab; with reduced motion it
 * holds one still frame, and without WebGL2 a still CSS version shows.
 */
export function PerspectiveGrid(props: PerspectiveGridProps) {
  const asked: Omit<PerspectiveGridProps, "preset"> = withPreset<PerspectiveGridProps>(
    props,
    perspectiveGridPresets,
  );
  // What is left open comes from the preset made for the shape.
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
  } = withPreset<PerspectiveGridProps>(
    { ...asked, preset: perspectiveGridHomes[asked.shape ?? "floor"] },
    perspectiveGridPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, perspectiveGridDefaults, perspectiveGridLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="perspective-grid"
      data-shape={look.shape}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={perspectiveGridStyles().root({ className })}
    >
      <PerspectiveGridDrawing
        key={look.shape}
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
