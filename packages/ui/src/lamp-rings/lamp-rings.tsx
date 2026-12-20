"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { lampRingsHomes, lampRingsPresets } from "./presets";
import {
  type LampRingsLook,
  type LampRingsProps,
  lampRingsColors,
  lampRingsDefaults,
  lampRingsStill,
  lampRingsStyles,
} from "./styles";

const lampRingsEngine = () =>
  import("./lamp-rings.engine").then((engine) => engine.createLampRings);

/** The least and the most of each number that isn't a share from 0 to 1. */
const lampRingsLimits: Readonly<Record<string, readonly [number, number]>> = {
  count: [1, 12],
  rotation: [-90, 90],
  tilt: [0, 75],
  speed: [0, 3],
  spin: [-1, 1],
  pointerPull: [0, 2],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: LampRingsLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer the rings are drawn on. */
function LampRingsDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = lampRingsStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, lampRingsEngine, {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, lampRingsColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={lampRingsStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Thin rings of light across the whole box behind its content, drawn with WebGL2 in theme colours.
 * Each is brightest at its sides and gone at the top and the bottom. `motion` lights them one after
 * another, lets them flow outward, or has them glow together, and a click sends a bright ring out.
 * Behind content marked `data-quiet` they are softened, so text there stays readable. It stops off
 * screen and in a hidden tab; with reduced motion it holds one still frame, and without WebGL2 a
 * still CSS version shows.
 */
export function LampRings(props: LampRingsProps) {
  const asked: Omit<LampRingsProps, "preset"> = withPreset<LampRingsProps>(props, lampRingsPresets);
  // What is left open comes from the preset made for the motion.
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
  } = withPreset<LampRingsProps>(
    { ...asked, preset: lampRingsHomes[asked.motion ?? "pulse"] },
    lampRingsPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, lampRingsDefaults, lampRingsLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="lamp-rings"
      data-motion={look.motion}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={lampRingsStyles().root({ className })}
    >
      <LampRingsDrawing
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
