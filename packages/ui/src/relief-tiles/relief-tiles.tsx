"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { reliefTilesPresets } from "./presets";
import {
  type ReliefTilesLook,
  type ReliefTilesProps,
  reliefTilesColors,
  reliefTilesDefaults,
  reliefTilesStill,
  reliefTilesStyles,
} from "./styles";

const reliefTilesEngine = () =>
  import("./relief-tiles.engine").then((engine) => engine.createReliefTiles);

/** The least and the most of each number that isn't a share from 0 to 1. */
const reliefTilesLimits: Readonly<Record<string, readonly [number, number]>> = {
  cell: [24, 160],
  gap: [0, 16],
  height: [0, 2],
  waveSize: [0.3, 3],
  angle: [0, 90],
  zoom: [0.5, 2],
  brightness: [0.2, 2],
  scale: [0.3, 3],
  seed: [1, 999],
  speed: [0, 3],
  pulse: [0, 2],
  pulseSpeed: [0.2, 3],
  pulseGap: [1, 20],
  pulseWidth: [0.3, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: ReliefTilesLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer the light is drawn on. */
function ReliefTilesDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = reliefTilesStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, reliefTilesEngine, {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, reliefTilesColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={reliefTilesStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A floor of glossy, cushion-like tiles that rolls in slow swells behind its content, grazed by two
 * coloured lights and drawn with WebGL2 in theme colours. Tiles near the pointer rise, and a click
 * sends a ring of raised tiles outward. Behind content marked `data-quiet` it is softened, so text
 * there stays readable. It stops off screen and in a hidden tab; with reduced motion it holds one
 * still frame, and without WebGL2 a still CSS version shows.
 */
export function ReliefTiles(props: ReliefTilesProps) {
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
  } = withPreset<ReliefTilesProps>(props, reliefTilesPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, reliefTilesDefaults, reliefTilesLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="relief-tiles"
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={reliefTilesStyles().root({ className })}
    >
      <ReliefTilesDrawing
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
