"use client";

import { type CSSProperties, type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { dawnGlowHomes, dawnGlowPresets } from "./presets";
import {
  type DawnGlowLook,
  type DawnGlowProps,
  dawnGlowColors,
  dawnGlowDefaults,
  dawnGlowStill,
  dawnGlowStyles,
  glowFade,
  glowGap,
  glowKeyframes,
  glowStart,
  glowStrength,
} from "./styles";

/** The drawing of the shapes that need a shader, fetched when the shape is first shown. */
const engines = {
  curtain: () => import("./dawn-glow-curtain.engine").then((engine) => engine.createCurtain),
  wave: () => import("./dawn-glow-wave.engine").then((engine) => engine.createWave),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const limits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.5, 2],
  height: [0.1, 1],
  layers: [1, 3],
  tilt: [-45, 45],
  angle: [60, 120],
  bands: [2, 6],
  brightness: [0.2, 2],
  speed: [0, 3],
  colorSpeed: [0, 2],
  pointerPull: [0, 2],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: DawnGlowLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer a shader draws on. Each shape gets a canvas of its own, so none inherits another's. */
function Drawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = dawnGlowStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(
    box,
    engines[look.shape === "wave" ? "wave" : "curtain"],
    {
      settings: look,
      quiet,
      running: onScreen && !(paused && ran),
      still: still || (paused && !ran),
    },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, dawnGlowColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={dawnGlowStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

const shade = (share: number) =>
  share >= 1 ? "black" : `color-mix(in srgb, black ${(share * 100).toFixed(2)}%, transparent)`;

/** A fine grain as an image of its own, so it needs nothing to load. */
const film = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** The slow slanted bands, which are plain CSS. */
function Bands({ box, look, quiet }: Pick<DrawingProps, "box" | "look" | "quiet">) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = dawnGlowStyles();
  const colors = dawnGlowColors(look);
  const strength = glowStrength[look.intensity] * look.opacity;
  // Along the slanted gradient, one box width across is this many cqw.
  const round = 100 * look.scale * Math.sin((look.angle * Math.PI) / 180);
  const along = (share: number) => `${(round * share).toFixed(3)}cqw`;
  const each = 1 / Math.round(look.bands);
  const start = glowStart(look.seed);
  const gap = shade(glowGap(look.glow));
  // What the fade at the edges leaves, one way and the other.
  const edge = look.edgeFade * 50;
  const rim = (way: string) =>
    `linear-gradient(${way}, transparent, black ${edge}%, black ${100 - edge}%, transparent)`;
  const fade = `linear-gradient(to ${look.origin === "top" ? "bottom" : "top"}, ${glowFade
    .map(([at, share]) => `${shade(share)} ${at * 100}%`)
    .join(", ")})`;
  useQuietMask(box, layer, colors, quiet, { most: Math.max(0.01, strength) });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      <style href="kolam-glow" precedence="kolam">
        {glowKeyframes}
      </style>
      <div
        className={styles.light()}
        style={
          {
            opacity: strength,
            filter: look.brightness === 1 ? undefined : `brightness(${look.brightness})`,
            maskImage: [fade, ...(edge > 0 ? [rim("90deg"), rim("0deg")] : [])].join(", "),
            maskComposite: "intersect",
            // Nothing moves at 0, and a cycle can't last for ever.
            "--k-speed": Math.max(look.speed, 1e-4),
            "--k-scale": look.scale,
          } as CSSProperties
        }
      >
        <div
          className={styles.bands()}
          style={{
            maskImage: `repeating-linear-gradient(${look.angle}deg, ${gap} ${along(-start * each)}, black ${along((0.5 - start) * each)}, ${gap} ${along((1 - start) * each)})`,
          }}
        >
          <div
            className={styles.colours()}
            style={{
              backgroundImage: `repeating-linear-gradient(${look.angle}deg, ${[...colors, colors[0]]
                .map((color, index) => `${color} ${along(index / colors.length - start)}`)
                .join(", ")})`,
            }}
          />
        </div>
        {look.grain > 0 ? (
          <div
            className={styles.grain()}
            style={{ backgroundImage: film, opacity: look.grain * 0.7 }}
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Light at dawn behind its content, in theme colours. `shape` picks one of three: one smooth curtain
 * of blended colour that hangs from the top, one glowing band across the middle of the box, or slow
 * slanted bands drawn in plain CSS. The curtain and the wave are drawn with WebGL2: they reach for
 * the pointer, and a click sends a movement through them. Behind content marked `data-quiet` the
 * light is softened, so text there stays readable. It stops off screen and in a hidden tab; with
 * reduced motion it holds one still frame, and without WebGL2 a still CSS version shows.
 */
export function DawnGlow(props: DawnGlowProps) {
  const asked: Omit<DawnGlowProps, "preset"> = withPreset<DawnGlowProps>(props, dawnGlowPresets);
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
    progress,
    ...rest
  } = withPreset<DawnGlowProps>(
    { ...asked, preset: dawnGlowHomes[asked.shape ?? "curtain"] },
    dawnGlowPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look: set, others } = splitLook(rest, dawnGlowDefaults, limits);
  const look = progress === undefined ? set : { ...set, progress };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="dawn-glow"
      data-glow={look.shape}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={dawnGlowStyles().root({ className })}
    >
      {look.shape === "bands" ? (
        <Bands box={own} look={look} quiet={quiet} />
      ) : (
        <Drawing
          key={look.shape}
          box={own}
          look={look}
          quiet={quiet}
          onScreen={onScreen}
          still={still}
          paused={paused}
        />
      )}
      {children}
    </div>
  );
}
