"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { colourWashHomes, colourWashPresets } from "./presets";
import {
  type ColourWashLook,
  type ColourWashProps,
  colourWashColors,
  colourWashDefaults,
  colourWashStill,
  colourWashStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const engines = {
  flow: () => import("./colour-wash-flow.engine").then((engine) => engine.createFlow),
  pools: () => import("./colour-wash-pools.engine").then((engine) => engine.createPools),
  blinds: () => import("./colour-wash-blinds.engine").then((engine) => engine.createBlinds),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const limits: Readonly<Record<string, readonly [number, number]>> = {
  angle: [-180, 180],
  bands: [1, 8],
  scale: [0.4, 2.5],
  count: [1, 8],
  size: [0.4, 2],
  lineWidth: [1, 8],
  ringCount: [1, 8],
  slats: [4, 40],
  minSlatWidth: [8, 120],
  bend: [-1, 1],
  contrast: [0, 2],
  saturation: [0, 2],
  lightSize: [0.1, 1.5],
  grainSize: [0.5, 4],
  speed: [0, 3],
  colorSpeed: [0, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: ColourWashLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function Drawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = colourWashStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, engines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, colourWashColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={colourWashStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Colour behind its content, drawn with WebGL2 in theme colours. `style` picks one of three: one
 * grainy gradient folded like silk, soft pools that mix like light or solid drops that merge and
 * snap apart, or wide slats that show only where one soft light falls on them. The pointer drags the
 * colours, pushes the pools or carries the light, and a click sends a movement through them. Behind
 * content marked `data-quiet` they are softened, so text there stays readable. It stops off screen
 * and in a hidden tab; with reduced motion it holds one still frame, and without WebGL2 a still CSS
 * version shows.
 */
export function ColourWash(props: ColourWashProps) {
  const asked: Omit<ColourWashProps, "preset"> = withPreset<ColourWashProps>(
    props,
    colourWashPresets,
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
  } = withPreset<ColourWashProps>(
    { ...asked, preset: colourWashHomes[asked.style ?? "flow"] },
    colourWashPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, colourWashDefaults, limits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="colour-wash"
      data-wash={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={colourWashStyles().root({ className })}
    >
      <Drawing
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
