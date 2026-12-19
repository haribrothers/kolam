"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { fabricFlowHomes, fabricFlowPresets } from "./presets";
import {
  type FabricFlowLook,
  type FabricFlowProps,
  fabricFlowColors,
  fabricFlowDefaults,
  fabricFlowStill,
  fabricFlowStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const fabricEngines = {
  sheen: () => import("./fabric-flow-sheen.engine").then((engine) => engine.createSheen),
  satin: () => import("./fabric-flow-satin.engine").then((engine) => engine.createSatin),
  sliced: () => import("./fabric-flow-sliced.engine").then((engine) => engine.createSliced),
  veil: () => import("./fabric-flow-veil.engine").then((engine) => engine.createVeil),
  bends: () => import("./fabric-flow-bends.engine").then((engine) => engine.createBends),
  iridescent: () =>
    import("./fabric-flow-iridescent.engine").then((engine) => engine.createIridescent),
  drape: () => import("./fabric-flow-drape.engine").then((engine) => engine.createDrape),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const fabricLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 3],
  foldCount: [2, 10],
  depth: [0, 2],
  height: [0, 2],
  duneSize: [0.4, 2.5],
  waveLayers: [1, 5],
  spacing: [8, 80],
  barWidth: [0.1, 1],
  ribbonHeight: [0.1, 2],
  spread: [0, 2],
  waveHeight: [0, 2],
  cuts: [0, 12],
  ribbonWidth: [0.2, 2],
  ribbonCount: [1, 5],
  waveCount: [0.2, 3],
  twist: [0, 2],
  fold: [0, 2],
  bend: [0, 2],
  angle: [-180, 180],
  tilt: [-30, 30],
  eyeHeight: [0.2, 2],
  zoom: [0.5, 2.5],
  curve: [-1, 1],
  lean: [0, 2],
  hueShift: [-180, 180],
  saturation: [0, 2],
  brightness: [0.2, 2],
  contrast: [0, 2],
  lightAngle: [-180, 180],
  speed: [0, 3],
  flow: [0, 2],
  turn: [-1, 1],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: FabricFlowLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function FabricDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = fabricFlowStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, fabricEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, fabricFlowColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={fabricFlowStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Cloth behind its content, drawn with WebGL2 in theme colours. `style` picks one of seven: glossy
 * folds, a land of dunes, a row of upright bars, one folded veil, arcs of light, a liquid that
 * changes colour, or one heavy fold seen close up. The light and the cloth turn to the pointer, and
 * a click sends a movement through them. Behind content marked `data-quiet` it is softened, so text
 * there stays readable. It stops off screen and in a hidden tab; with reduced motion it holds one
 * still frame, and without WebGL2 a still CSS version shows.
 */
export function FabricFlow(props: FabricFlowProps) {
  const asked: Omit<FabricFlowProps, "preset"> = withPreset<FabricFlowProps>(
    props,
    fabricFlowPresets,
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
  } = withPreset<FabricFlowProps>(
    { ...asked, preset: fabricFlowHomes[asked.style ?? "sheen"] },
    fabricFlowPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, fabricFlowDefaults, fabricLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="fabric-flow"
      data-cloth={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={fabricFlowStyles().root({ className })}
    >
      <FabricDrawing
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
