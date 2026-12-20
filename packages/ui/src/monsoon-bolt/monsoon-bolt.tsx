"use client";

import { type RefObject, useImperativeHandle, useRef, useState } from "react";
import {
  type BackgroundPoint,
  type QuietProps,
  useBackground,
  useQuietMask,
} from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { monsoonBoltPresets } from "./presets";
import {
  type MonsoonBoltLook,
  type MonsoonBoltProps,
  monsoonBoltColors,
  monsoonBoltDefaults,
  monsoonBoltStill,
  monsoonBoltStyles,
} from "./styles";

const monsoonBoltEngine = () => import("./monsoon-bolt.engine").then((engine) => engine.createBolt);

/** The least and the most of each number that isn't a share from 0 to 1. */
const monsoonBoltLimits: Readonly<Record<string, readonly [number, number]>> = {
  bolts: [1, 4],
  branches: [0, 8],
  thickness: [0.3, 3],
  size: [0.3, 1.5],
  angle: [-60, 60],
  offsetX: [-0.5, 0.5],
  brightness: [0.2, 2],
  speed: [0, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: MonsoonBoltLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
  act: RefObject<((name: string, at?: BackgroundPoint) => void) | null>;
}

/** The layer the bolt is drawn on. */
function MonsoonBoltDrawing({ box, look, quiet, onScreen, still, paused, act }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = monsoonBoltStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const background = useBackground(box, monsoonBoltEngine, {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  const { canvas, failed } = background;
  useImperativeHandle(act, () => background.act);
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, monsoonBoltColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={monsoonBoltStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * One forked bolt that crawls slowly down behind its content, drawn with WebGL2 in a theme colour.
 * It bends toward the pointer, and a click, or `ref.strike(point?)` from a button, brings another
 * one down to that place. It never flashes: its light only ever rises and falls softly. Behind
 * content marked `data-quiet` it is softened, so text there stays readable. It stops off screen and
 * in a hidden tab; with reduced motion it holds one still frame, and without WebGL2 a still CSS
 * version shows.
 */
export function MonsoonBolt(props: MonsoonBoltProps) {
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
  } = withPreset<MonsoonBoltProps>(props, monsoonBoltPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const act = useRef<((name: string, at?: BackgroundPoint) => void) | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, monsoonBoltDefaults, monsoonBoltLimits);

  useImperativeHandle(ref, () =>
    Object.assign(own.current as HTMLDivElement, {
      strike: (point?: BackgroundPoint) => act.current?.("strike", point),
    }),
  );

  return (
    <div
      {...others}
      ref={own}
      data-slot="monsoon-bolt"
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={monsoonBoltStyles().root({ className })}
    >
      <MonsoonBoltDrawing
        box={own}
        look={look}
        quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
        onScreen={onScreen}
        still={still}
        paused={paused}
        act={act}
      />
      {children}
    </div>
  );
}
