"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scanSweepHomes, scanSweepPresets } from "./presets";
import {
  type ScanSweepLook,
  type ScanSweepProps,
  scanSweepColors,
  scanSweepDefaults,
  scanSweepStill,
  scanSweepStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const scanSweepEngines = {
  round: () => import("./scan-sweep-round.engine").then((engine) => engine.createRound),
  lines: () => import("./scan-sweep-lines.engine").then((engine) => engine.createLines),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const scanSweepLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.3, 2],
  rings: [1, 12],
  spokes: [0, 36],
  tilt: [0, 75],
  density: [0.4, 2.5],
  waveCount: [0, 4],
  waveHeight: [0, 2.5],
  lineWidth: [0.5, 4],
  brightness: [0.2, 2],
  contacts: [0, 16],
  pointSize: [0.4, 3],
  speed: [-3, 3],
  scanSpeed: [0.2, 3],
  scanGap: [0.3, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: ScanSweepLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function ScanSweepDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = scanSweepStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, scanSweepEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, scanSweepColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={scanSweepStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A scan behind its content, drawn with WebGL2 in theme colours. `style` picks a finely drawn dial,
 * whose arm goes round once every 4 s and finds what is there, or a field of waving lines that a
 * scan lights one after another. The pointer is found like any contact, and a click sends a ring of
 * light out. Behind content marked `data-quiet` it is softened, so text there stays readable. It
 * stops off screen and in a hidden tab; with reduced motion it holds one still frame, and without
 * WebGL2 a still CSS version shows.
 */
export function ScanSweep(props: ScanSweepProps) {
  const asked: Omit<ScanSweepProps, "preset"> = withPreset<ScanSweepProps>(props, scanSweepPresets);
  // What is left open comes from the preset made for the style.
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
  } = withPreset<ScanSweepProps>(
    { ...asked, preset: scanSweepHomes[asked.style ?? "round"] },
    scanSweepPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, scanSweepDefaults, scanSweepLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="scan-sweep"
      data-scan={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={scanSweepStyles().root({ className })}
    >
      <ScanSweepDrawing
        key={look.style}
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
