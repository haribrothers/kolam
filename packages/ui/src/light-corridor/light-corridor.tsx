"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { lightCorridorHomes, lightCorridorPresets } from "./presets";
import {
  type LightCorridorLook,
  type LightCorridorProps,
  lightCorridorColors,
  lightCorridorDefaults,
  lightCorridorStill,
  lightCorridorStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const lightCorridorEngines = {
  corridor: () =>
    import("./light-corridor-corridor.engine").then((engine) => engine.createCorridor),
  spiral: () => import("./light-corridor-spiral.engine").then((engine) => engine.createSpiral),
  fall: () => import("./light-corridor-fall.engine").then((engine) => engine.createFall),
  road: () => import("./light-corridor-road.engine").then((engine) => engine.createRoad),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const lightCorridorLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.5, 2],
  lines: [1, 120],
  layers: [1, 5],
  twist: [0.25, 4],
  bend: [-2, 2],
  lineWidth: [0.3, 4],
  count: [20, 500],
  density: [0.4, 2],
  streakWidth: [0.3, 4],
  streakLength: [0.2, 3],
  zoom: [0.2, 2],
  lanes: [1, 5],
  roadWidth: [0.4, 2],
  trailCount: [4, 120],
  trailLength: [0.2, 3],
  lightSize: [0.3, 3],
  poles: [0, 12],
  poleHeight: [0.2, 3],
  view: [0.6, 1.8],
  brightness: [0.2, 2],
  speed: [0, 3],
  pulseCount: [0, 60],
  pulseLength: [0.2, 3],
  pulseWidth: [0.3, 3],
  pulseSpeed: [0.2, 3],
  streaks: [0, 2],
  spin: [-3, 3],
  colorSpeed: [0, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  rush: [0, 2],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: LightCorridorLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function LightCorridorDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = lightCorridorStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, lightCorridorEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, lightCorridorColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={lightCorridorStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Light that runs into the distance behind its content, drawn with WebGL2 in theme colours. `style`
 * picks a tube of fine fibres with pulses of light, arms that wind into the dark, streaks that fall
 * inside a dome, or the trails of traffic on a night road. Its far end follows the pointer, and a
 * click sends light through it. Behind content marked `data-quiet` it is softened, so text there
 * stays readable. It stops off screen and in a hidden tab; with reduced motion it holds one still
 * frame, and without WebGL2 a still CSS version shows.
 */
export function LightCorridor(props: LightCorridorProps) {
  const asked: Omit<LightCorridorProps, "preset"> = withPreset<LightCorridorProps>(
    props,
    lightCorridorPresets,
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
  } = withPreset<LightCorridorProps>(
    { ...asked, preset: lightCorridorHomes[asked.style ?? "corridor"] },
    lightCorridorPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, lightCorridorDefaults, lightCorridorLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="light-corridor"
      data-corridor={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={lightCorridorStyles().root({ className })}
    >
      <LightCorridorDrawing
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
