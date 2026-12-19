"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { spectrumHomes, spectrumPresets } from "./presets";
import {
  type SpectrumLook,
  type SpectrumProps,
  spectrumColors,
  spectrumDefaults,
  spectrumStill,
  spectrumStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const spectrumEngines = {
  pyramid: () => import("./spectrum-pyramid.engine").then((engine) => engine.createPyramid),
  burst: () => import("./spectrum-burst.engine").then((engine) => engine.createBurst),
  mosaic: () => import("./spectrum-mosaic.engine").then((engine) => engine.createMosaic),
  shards: () => import("./spectrum-shards.engine").then((engine) => engine.createShards),
  refract: () => import("./spectrum-refract.engine").then((engine) => engine.createRefract),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const spectrumLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.4, 2],
  height: [0.4, 1.4],
  baseWidth: [0.3, 1.5],
  zoom: [0.4, 2.5],
  rays: [0, 60],
  rayWidth: [0.2, 2],
  bend: [-1, 1],
  tileSize: [0.4, 2.5],
  gap: [0, 0.4],
  rotation: [-45, 45],
  tileTilt: [0, 2],
  bands: [0.4, 4],
  printSize: [0.4, 2],
  count: [100, 2400],
  shardSize: [0.4, 2.5],
  spread: [0.2, 2],
  twist: [-1, 1],
  billow: [0, 2],
  position: [0.2, 0.8],
  hueShift: [-180, 180],
  saturation: [0, 2],
  brightness: [0.2, 2],
  depthBlur: [0, 2],
  offsetX: [-0.5, 0.5],
  offsetY: [-0.5, 0.5],
  speed: [0, 3],
  flow: [0, 2],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  lean: [0, 2],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: SpectrumLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function SpectrumDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = spectrumStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, spectrumEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, spectrumColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={spectrumStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Light split into colour behind its content, drawn with WebGL2 in theme colours. `style` picks one
 * of five: one huge pyramid of light, a burst of rays seen from inside, a wall of mirror tiles,
 * ribbons of glass splinters, or a beam that a prism opens into a fan. They answer the pointer, and
 * a click sends light through them. Behind content marked `data-quiet` they are softened, so text
 * there stays readable. They stop off screen and in a hidden tab; with reduced motion they hold one
 * still frame, and without WebGL2 a still CSS version shows.
 */
export function Spectrum(props: SpectrumProps) {
  const asked: Omit<SpectrumProps, "preset"> = withPreset<SpectrumProps>(props, spectrumPresets);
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
  } = withPreset<SpectrumProps>(
    { ...asked, preset: spectrumHomes[asked.style ?? "pyramid"] },
    spectrumPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, spectrumDefaults, spectrumLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="spectrum"
      data-light={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={spectrumStyles().root({ className })}
    >
      <SpectrumDrawing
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
