"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { lightPourPresets } from "./presets";
import {
  type LightPourLook,
  type LightPourProps,
  lightPourColors,
  lightPourDefaults,
  lightPourStill,
  lightPourStyles,
} from "./styles";

const lightPourEngine = () => import("./light-pour.engine").then((engine) => engine.createPour);

/** The least and the most of each number that isn't a share from 0 to 1. */
const lightPourLimits: Readonly<Record<string, readonly [number, number]>> = {
  brightness: [0.2, 2],
  beamWidth: [0.3, 3],
  flare: [0, 2],
  spread: [0.2, 2],
  specks: [0, 2],
  streaks: [0, 2],
  seed: [1, 999],
  flow: [0, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  revealSize: [0.2, 3],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: LightPourLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer the light is drawn on. */
function LightPourDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = lightPourStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, lightPourEngine, {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, lightPourColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={lightPourStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A beam of light that falls from the top onto a card and pours over its corners, drawn with
 * WebGL2 in theme colours. The card is `target`, or the element marked `data-light-target`
 * inside; the light follows it every frame. The card's content stays above the light. Behind
 * content marked `data-quiet` the light is softened, so text there stays readable. It stops off
 * screen and in a hidden tab; with reduced motion it holds one still frame, and without WebGL2 a
 * still CSS version shows.
 */
export function LightPour(props: LightPourProps) {
  const {
    target,
    paused = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset<LightPourProps>(props, lightPourPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, lightPourDefaults, lightPourLimits);

  // A card given by ref is marked, so the drawing finds it the way it finds a marked one.
  useEffect(() => {
    const card = target?.current;
    if (!card || card.hasAttribute("data-light-target")) return;
    card.setAttribute("data-light-target", "");
    return () => card.removeAttribute("data-light-target");
  });

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="light-pour"
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={lightPourStyles().root({ className })}
    >
      <LightPourDrawing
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
