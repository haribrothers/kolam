"use client";

import { type KeyboardEvent, type RefObject, useImperativeHandle, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { powderDriftHomes, powderDriftPresets } from "./presets";
import {
  type PowderDriftKind,
  type PowderDriftLook,
  type PowderDriftProps,
  powderDriftColors,
  powderDriftDefaults,
  powderDriftKind,
  powderDriftStill,
  powderDriftStyles,
} from "./styles";

/** Each drawing, fetched when it is first shown. */
const engines = {
  powder: () => import("./powder-drift-powder.engine").then((engine) => engine.createPowder),
  petals: () => import("./powder-drift-petals.engine").then((engine) => engine.createPetals),
  stars: () => import("./powder-drift-stars.engine").then((engine) => engine.createStars),
  beads: () => import("./powder-drift-beads.engine").then((engine) => engine.createBeads),
  bowl: () => import("./powder-drift-bowl.engine").then((engine) => engine.createBowl),
  box: () => import("./powder-drift-box.engine").then((engine) => engine.createBox),
  fly: () => import("./powder-drift-fly.engine").then((engine) => engine.createFly),
  flakes: () => import("./powder-drift-flakes.engine").then((engine) => engine.createFlakes),
  dashes: () => import("./powder-drift-dashes.engine").then((engine) => engine.createDashes),
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  /** Where it puts a way to shake what it draws. */
  shake: RefObject<(() => void) | null>;
  kind: PowderDriftKind;
  look: PowderDriftLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function PowderDrawing({ box, shake, kind, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = powderDriftStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed, act } = useBackground(box, engines[kind], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  useImperativeHandle(shake, () => () => act("shake"));
  // A canvas softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, powderDriftColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={powderDriftStill(look, kind)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Specks of colour drifting like kolam powder behind their content: powder, petals, stars or beads
 * that drift, fall, rise, gather into a flower ring round the pointer or pile into a bowl. Large
 * shaded balls can fill the whole box, the stars can be flown through, snow falls in real pixels,
 * and dashes point at the middle of a waving ring. Behind content marked `data-quiet` it is
 * softened, so text there stays readable. It stops off screen and in a hidden tab; with reduced
 * motion it holds one settled frame. The bowl and the box of balls can be shaken with their Shake
 * button, or with Space while they have focus.
 */
export function PowderDrift(props: PowderDriftProps) {
  const asked: Omit<PowderDriftProps, "preset"> = withPreset<PowderDriftProps>(
    props,
    powderDriftPresets,
  );
  const kind = powderDriftKind(asked);
  // What is left open comes from the preset made for the fuller drawings.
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
  } = withPreset<PowderDriftProps>(
    { ...asked, preset: powderDriftHomes[kind] },
    powderDriftPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const shaker = useRef<(() => void) | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  // Each setting left out takes its default; the engines keep every number within reason.
  const look = { ...powderDriftDefaults };
  const others: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest))
    if (!(name in look)) others[name] = value;
    else if (value !== undefined) Object.assign(look, { [name]: value });
  const bowl = kind === "bowl" || kind === "box";
  const styles = powderDriftStyles({ bowl });
  const shake = () => shaker.current?.();
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== " " || event.target !== event.currentTarget) return;
    event.preventDefault();
    shake();
  };

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="powder-drift"
      data-specks={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({ className })}
    >
      <PowderDrawing
        key={kind}
        box={own}
        shake={shaker}
        kind={kind}
        look={look}
        quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
        onScreen={onScreen}
        still={still}
        paused={paused}
      />
      {bowl && !still ? (
        <>
          {/* biome-ignore lint/a11y/useSemanticElements: the bowl is a focusable group, not a form fieldset. */}
          <div
            role="group"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: the bowl takes focus so Space can shake it.
            tabIndex={0}
            aria-label={kind === "box" ? "Box of balls" : "Bead bowl"}
            aria-keyshortcuts="Space"
            aria-description={`Press Space to shake the ${kind}.`}
            onKeyDown={onKeyDown}
            className={styles.bowl()}
          />
          <Button variant="outline" size="sm" onClick={shake} className={styles.shake()}>
            Shake
          </Button>
        </>
      ) : null}
      {children}
    </div>
  );
}
