"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamFlowHomes, kolamFlowPresets } from "./presets";
import {
  type KolamFlowLook,
  type KolamFlowProps,
  kolamFlowColors,
  kolamFlowDefaults,
  kolamFlowStill,
  kolamFlowStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const flowEngines = {
  lines: () => import("./kolam-flow-lines.engine").then((engine) => engine.createLines),
  pinched: () => import("./kolam-flow-pinched.engine").then((engine) => engine.createPinched),
  fibres: () => import("./kolam-flow-fibres.engine").then((engine) => engine.createFibres),
  flux: () => import("./kolam-flow-flux.engine").then((engine) => engine.createFlux),
  twists: () => import("./kolam-flow-twists.engine").then((engine) => engine.createTwists),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const flowLimits: Readonly<Record<string, readonly [number, number]>> = {
  count: [1, 160],
  layers: [1, 5],
  fibresEach: [8, 120],
  dotDensity: [0.3, 2],
  lineWidth: [0.5, 8],
  scale: [0.4, 2],
  angle: [-90, 90],
  height: [0, 2],
  gap: [0.2, 2],
  folds: [0, 4],
  crossings: [1, 4],
  waveCount: [0, 4],
  spread: [0.2, 2],
  depth: [0, 2],
  twist: [0, 2],
  turbulence: [0, 2],
  edgeWidth: [0, 2],
  brightness: [0.2, 2],
  glowReach: [0, 2],
  foldLight: [0, 2],
  depthBlur: [0, 2],
  speed: [0, 3],
  roll: [0, 2],
  drift: [-2, 2],
  pulses: [0, 6],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: KolamFlowLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function FlowDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = kolamFlowStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, flowEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, kolamFlowColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={kolamFlowStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Threads that flow behind their content like kolam strands let loose, drawn with WebGL2 in theme
 * colours. `style` picks one of five: one sheet of hairlines that folds over itself, glowing
 * threads that cross at one point, ribbons of fine dots, loose strokes of liquid light, or cords
 * of threads wound round each other. They answer the pointer, and a click sends a wave or light
 * through them. Behind content marked `data-quiet` they are softened, so text there stays
 * readable. They stop off screen and in a hidden tab; with reduced motion they hold one still
 * frame, and without WebGL2 a still CSS version shows.
 */
export function KolamFlow(props: KolamFlowProps) {
  const asked: Omit<KolamFlowProps, "preset"> = withPreset<KolamFlowProps>(props, kolamFlowPresets);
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
  } = withPreset<KolamFlowProps>(
    { ...asked, preset: kolamFlowHomes[asked.style ?? "lines"] },
    kolamFlowPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, kolamFlowDefaults, flowLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="kolam-flow"
      data-flow={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={kolamFlowStyles().root({ className })}
    >
      <FlowDrawing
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
