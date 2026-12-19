"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { emberFieldHomes, emberFieldPresets } from "./presets";
import {
  type EmberFieldLook,
  type EmberFieldProps,
  emberFieldColors,
  emberFieldDefaults,
  emberFieldStill,
  emberFieldStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const emberEngines = {
  wave: () => import("./ember-field-wave.engine").then((engine) => engine.createWave),
  swirl: () => import("./ember-field-swirl.engine").then((engine) => engine.createSwirl),
  screen: () => import("./ember-field-screen.engine").then((engine) => engine.createScreen),
  currents: () => import("./ember-field-currents.engine").then((engine) => engine.createCurrents),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const emberLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 2],
  thickness: [0.2, 2.5],
  bend1: [0.2, 2],
  bend2: [0, 2],
  zoom: [0.5, 2],
  swirl: [0, 2],
  pixelSize: [1, 16],
  waveHeight: [0, 2],
  waveCount: [0.3, 2.5],
  tones: [2, 5],
  columns: [24, 200],
  bend: [0, 2],
  angle: [-90, 90],
  offsetX: [-0.5, 0.5],
  offsetY: [-0.5, 0.5],
  brightness: [0.2, 2],
  screenLineCount: [40, 400],
  speed: [0, 3],
  speed2: [0, 3],
  turn: [-2, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: EmberFieldLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function EmberDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = emberFieldStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, emberEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, emberFieldColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={emberFieldStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Glowing colour behind its content, drawn with WebGL2 in theme colours. `style` picks one of four:
 * two neon ribbons that loop through each other, wet paint wound into one whirl, big blocky shapes
 * on an old curved screen, or slow glowing pools. `finish="crt"` puts any of them on that screen.
 * They answer the pointer, and a click sends a swell, spins a whirlpool or changes the channel.
 * Behind content marked `data-quiet` the glow is softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion it holds one still frame, and without WebGL2
 * a still CSS version shows.
 */
export function EmberField(props: EmberFieldProps) {
  const asked: Omit<EmberFieldProps, "preset"> = withPreset<EmberFieldProps>(
    props,
    emberFieldPresets,
  );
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
  } = withPreset<EmberFieldProps>(
    { ...asked, preset: emberFieldHomes[asked.style ?? "wave"] },
    emberFieldPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, emberFieldDefaults, emberLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="ember-field"
      data-ember={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={emberFieldStyles().root({ className })}
    >
      <EmberDrawing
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
