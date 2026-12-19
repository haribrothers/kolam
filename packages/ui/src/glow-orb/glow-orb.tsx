"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glowOrbHomes, glowOrbPresets } from "./presets";
import {
  type GlowOrbLook,
  type GlowOrbProps,
  glowOrbColors,
  glowOrbDefaults,
  glowOrbStill,
  glowOrbStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const engines = {
  soft: () => import("./glow-orb-soft.engine").then((engine) => engine.createSoft),
  halo: () => import("./glow-orb-halo.engine").then((engine) => engine.createHalo),
  glass: () => import("./glow-orb-glass.engine").then((engine) => engine.createGlass),
  filaments: () => import("./glow-orb-filaments.engine").then((engine) => engine.createFilaments),
  rings: () => import("./glow-orb-rings.engine").then((engine) => engine.createRings),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const limits: Readonly<Record<string, readonly [number, number]>> = {
  // Below 0 no level is given, and it follows a rhythm of its own.
  level: [-1, 1],
  sensitivity: [0, 3],
  size: [0.2, 1],
  currents: [0, 2],
  rimThreads: [1, 5],
  dustCount: [0, 9000],
  count: [1, 12],
  height: [0, 2],
  scale: [0.4, 2],
  glassSize: [0.5, 1.2],
  rotation: [-90, 90],
  tilt: [0, 75],
  tiltX: [-75, 75],
  tiltY: [-75, 75],
  hueShift: [-180, 180],
  saturation: [0, 2],
  brightness: [0.2, 2],
  speed: [0, 3],
  dustSpeed: [0, 3],
  spin: [-1, 1],
  pointerPull: [0, 2],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: GlowOrbLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function Drawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = glowOrbStyles();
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
  useQuietMask(box, layer, glowOrbColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={glowOrbStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A glowing orb for an assistant or a hero, drawn with WebGL2 in theme colours. `style` picks one of
 * five: a drop that holds a cloud, one ring of light, a dark ball of dust with a crackling rim, a
 * ribbon of light in clear glass, or thin rings lit one after another. `state` eases it between
 * resting, listening, thinking and speaking, and `level` is how loud the voice is. It is hidden from
 * screen readers, so say what the assistant is doing in text. It fills its box and works from 64 px
 * up. It stops off screen and in a hidden tab; with reduced motion it shows its state as a still
 * shape, and without WebGL2 a still CSS version shows.
 */
export function GlowOrb(props: GlowOrbProps) {
  const asked: Omit<GlowOrbProps, "preset"> = withPreset<GlowOrbProps>(props, glowOrbPresets);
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
  } = withPreset<GlowOrbProps>(
    { ...asked, preset: glowOrbHomes[asked.style ?? "soft"] },
    glowOrbPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook({ level: -1, ...rest }, glowOrbDefaults, limits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="glow-orb"
      data-orb={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={glowOrbStyles().root({ className })}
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
