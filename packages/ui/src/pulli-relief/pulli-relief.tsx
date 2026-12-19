"use client";

import { type RefObject, useRef, useState } from "react";
import {
  clamp,
  type QuietProps,
  useBackground,
  useQuietMask,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliReliefHomes, pulliReliefPresets } from "./presets";
import {
  type PulliReliefLook,
  type PulliReliefProps,
  pulliReliefColors,
  pulliReliefStill,
  pulliReliefStyles,
} from "./styles";

/** Each surface's drawing, fetched when the surface is first shown. */
const surfaceEngines = {
  cloth: () => import("./pulli-relief-cloth.engine").then((engine) => engine.createCloth),
  sea: () => import("./pulli-relief-sea.engine").then((engine) => engine.createSea),
  pond: () => import("./pulli-relief-pond.engine").then((engine) => engine.createPond),
  cloud: () => import("./pulli-relief-cloud.engine").then((engine) => engine.createCloud),
  flat: () => import("./pulli-relief-flat.engine").then((engine) => engine.createFlat),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const limits: Readonly<Record<string, readonly [number, number]>> = {
  cell: [2, 40],
  markSize: [0.1, 1],
  markHeight: [1, 4],
  scale: [0.25, 4],
  height: [0, 2],
  density: [0, 2],
  seed: [0, 999],
  tiltX: [-60, 60],
  tiltY: [-60, 60],
  lightAngle: [-90, 90],
  shine: [0, 2],
  contrast: [0, 3],
  brightness: [-1, 1],
  tones: [2, 16],
  speed: [0, 3],
  direction: [0, 360],
  drift: [0, 2],
  pointerSize: [10, 400],
  pointerPull: [0, 2],
  trail: [0, 4],
  ringSpeed: [0, 3],
  ringWidth: [0.1, 4],
  ringStrength: [0, 2],
  autoRing: [0, 60],
  cutoutSize: [0.1, 1],
  entranceTime: [0.1, 10],
};

interface ReliefDrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: PulliReliefLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one surface is drawn on. Each gets a canvas of its own, so none inherits another's. */
function ReliefDrawing({ box, look, quiet, onScreen, still, paused }: ReliefDrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = pulliReliefStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, surfaceEngines[look.surface], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, pulliReliefColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={pulliReliefStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A dense field of pulli dots, slats or other marks that grow and shrink to show light moving over
 * draped cloth, a sea, a pond, clouds or a wall of sound, drawn with WebGL2 in theme colours. The
 * pointer stirs the surface and a click sends a ring across it. Behind content marked `data-quiet`
 * it is softened, so text there stays readable. It stops off screen and in a hidden tab; with
 * reduced motion it holds one still frame, and without WebGL2 a still CSS version shows.
 */
export function PulliRelief(props: PulliReliefProps) {
  const asked: Omit<PulliReliefProps, "preset"> = withPreset<PulliReliefProps>(
    props,
    pulliReliefPresets,
  );
  // What is left open comes from the preset made for the surface.
  const {
    mark = "pulli",
    surface = "cloth",
    cell = 10,
    markSize = 0.9,
    markHeight = 1,
    roundness = 0.75,
    sizeVariety = 0,
    growth = 0.6,
    characters = ".:-+*o%#@",
    scale = 1,
    height = 0.9,
    crest = 0.4,
    detail = 0.3,
    density = 1,
    seed = 0,
    recede = 0,
    tiltX = 0,
    tiltY = 0,
    haze = 0.5,
    lightAngle = 0,
    shine = 0.8,
    contrast = 1.2,
    brightness = 0,
    glow = 0.3,
    twinkle = 0,
    shading = "none",
    tones = 4,
    color1 = "foreground",
    color2 = "accent",
    color3 = "none",
    color4 = "none",
    ground = "transparent",
    opacity = 1,
    grain = 0,
    speed = 1,
    direction = 20,
    drift = 0,
    paused = false,
    pointerEffect = "stir",
    pointerSize = 60,
    pointerPull = 0.6,
    trail = 1.2,
    swirl = 0,
    lean = 0,
    clickRing = true,
    ringSpeed = 1,
    ringWidth = 1,
    ringStrength = 1,
    autoRing = 0,
    cutout = "",
    cutoutSize = 0.6,
    fade = "edges",
    fadeSize = 0.4,
    entrance = true,
    entranceTime = 1.5,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    style,
    children,
    ref,
    ...rest
  } = withPreset<PulliReliefProps>(
    { ...asked, preset: pulliReliefHomes[asked.surface ?? "cloth"] },
    pulliReliefPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = pulliReliefStyles();
  const given: PulliReliefLook = {
    mark,
    surface,
    cell,
    markSize,
    markHeight,
    roundness,
    sizeVariety,
    growth,
    characters,
    scale,
    height,
    crest,
    detail,
    density,
    seed,
    recede,
    tiltX,
    tiltY,
    haze,
    lightAngle,
    shine,
    contrast,
    brightness,
    glow,
    twinkle,
    shading,
    tones,
    color1,
    color2,
    color3,
    color4,
    ground,
    opacity,
    grain,
    speed,
    direction,
    drift,
    pointerEffect,
    pointerSize,
    pointerPull,
    trail,
    swirl,
    lean,
    clickRing,
    ringSpeed,
    ringWidth,
    ringStrength,
    autoRing,
    cutout,
    cutoutSize,
    fade,
    fadeSize,
    entrance,
    entranceTime,
  };
  const look = Object.fromEntries(
    Object.entries(given).map(([name, value]) => [
      name,
      typeof value === "number" ? clamp(value, ...(limits[name] ?? [0, 1])) : value,
    ]),
  ) as PulliReliefLook;
  const quiet: QuietProps = { quietZone, quietPadding, quietFeather, quietShape };

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="pulli-relief"
      data-surface={surface}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({ className })}
      style={ground === "transparent" ? style : { backgroundColor: tokenColor(ground), ...style }}
    >
      <ReliefDrawing
        key={surface}
        box={own}
        look={look}
        quiet={quiet}
        onScreen={onScreen}
        still={still}
        paused={paused}
      />
      {cutout ? <span className={styles.word()}>{cutout}</span> : null}
      {children}
    </div>
  );
}
