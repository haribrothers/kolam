"use client";

import { type CSSProperties, type RefObject, useEffect, useRef, useState } from "react";
import {
  clamp,
  type QuietProps,
  useBackground,
  useBackgroundState,
  useQuietMask,
  watchQuietPlaces,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliFieldHomes, pulliFieldPresets } from "./presets";
import {
  type PulliFieldLook,
  type PulliFieldProps,
  pulliDotSizes,
  pulliFieldStyles,
  pulliForms,
  pulliKeyframes,
  pulliLensDefaults,
  pulliLensStill,
  pulliLensWays,
  pulliMoment,
  pulliRing,
  pulliWaveSpeeds,
} from "./styles";

/** The least and the most of each of a lens's numbers that isn't a share from 0 to 1. */
const lensLimits: Readonly<Record<string, readonly [number, number]>> = {
  dotGap: [8, 40],
  lensSize: [80, 480],
  lensStrength: [0.2, 2],
  twist: [-180, 180],
  glowSize: [0.3, 2],
  colorAngle: [0, 360],
  waveHeight: [0, 24],
};

/** Each dot's middle, in px from the grid's corner, and how far it reaches at the crest. */
const middles = (grid: Element) =>
  ([...grid.children] as HTMLElement[]).map((dot) => ({
    dot,
    x: dot.offsetLeft + dot.offsetWidth / 2,
    y: dot.offsetTop + dot.offsetHeight / 2,
    reach: Math.max(dot.offsetWidth, dot.offsetHeight) * 0.8,
  }));

/** The field under a lens, whose drawing is fetched when it is first shown. */
function PulliLens({
  box,
  look,
  quiet,
  onScreen,
  still,
  paused,
}: {
  box: RefObject<HTMLDivElement | null>;
  look: PulliFieldLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = pulliFieldStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(
    box,
    () => import("./pulli-field.engine").then((engine) => engine.createLens),
    {
      settings: look,
      quiet,
      running: onScreen && !(paused && ran),
      still: still || (paused && !ran),
    },
  );
  const colors = [look.color1, look.color2, look.glowColor].map(tokenColor);
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, [...colors, "var(--foreground)"], quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.still({ className: "[container-type:size]" })}>
          {pulliLensStill(look).map((style, index) => (
            <div key={index} className={styles.still()} style={style} />
          ))}
        </div>
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A kolam dot grid behind its content, with waves rippling out from the centre: each crest lights
 * the dots in the crest colour (the accent by default), then they settle back to the dot colour.
 * With a `lens` it is a fine field of dots drawn with WebGL2 instead: they spread, swell and light
 * up under a lens that follows the pointer, or are drawn in by it, and press and hold looks closer.
 * Behind content marked `data-quiet` the dots are softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion every dot rests.
 */
export function PulliField(props: PulliFieldProps) {
  const asked: Omit<PulliFieldProps, "preset"> = withPreset<PulliFieldProps>(
    props,
    pulliFieldPresets,
  );
  // What is left open comes from the preset made for the lens.
  const { look, others } = splitLook(
    withPreset<PulliFieldProps>(
      { ...asked, preset: pulliFieldHomes[asked.lens ?? "none"] },
      pulliFieldPresets,
    ),
    pulliLensDefaults as Pick<PulliFieldLook, keyof typeof pulliLensDefaults>,
    lensLimits,
  );
  const { lens } = look;
  const {
    paused = false,
    shape = "pulli",
    glyphs = "+×○",
    columns = 15,
    rows = 9,
    dotSize = 6,
    dotColor = "faint-foreground",
    effect = "wave",
    waveSpeed = "normal",
    crest = "accent",
    clickRipple = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    style,
    children,
    ref,
    ...rest
  } = others;
  const own = useRef<HTMLDivElement | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  const { onScreen, still } = useBackgroundState(own);
  const styles = pulliFieldStyles({ shape, effect });
  const characters = [...(glyphs.trim() || "+")];
  const dots = Array.from({ length: lens === "none" ? columns * rows : 0 }, (_, index) =>
    pulliRing(index, columns, rows),
  );

  useEffect(() => {
    const [field, layer] = [own.current, grid.current];
    if (!field || !layer) return;
    const colors = [tokenColor(dotColor), tokenColor(crest)];
    const zone = { quietZone, quietPadding, quietFeather, quietShape };
    return watchQuietPlaces(field, layer, colors, zone, (keepAt) => {
      // Every dot is measured before any is changed, so the page is laid out once.
      for (const { dot, x, y, reach } of middles(layer)) {
        const keep = keepAt(x, y, reach);
        if (keep < 1) dot.style.setProperty("--k-quiet", keep.toFixed(3));
        else dot.style.removeProperty("--k-quiet");
      }
    });
  }, [
    lens,
    quietZone,
    quietPadding,
    quietFeather,
    quietShape,
    dotColor,
    crest,
    shape,
    columns,
    rows,
    dotSize,
  ]);

  useEffect(() => {
    const [field, layer] = [own.current, grid.current];
    if (!field || !layer || !clickRipple || still) return;
    const ripple = (event: MouseEvent) => {
      const origin = field.getBoundingClientRect();
      // A key press on a control inside has no place of its own: the ring starts at the control.
      const from =
        event.detail === 0 && event.target instanceof Element
          ? event.target.getBoundingClientRect()
          : { left: event.clientX, top: event.clientY, width: 0, height: 0 };
      const x = from.left + from.width / 2 - origin.left;
      const y = from.top + from.height / 2 - origin.top;
      const cell = Math.max(1, Math.min(layer.clientWidth / columns, layer.clientHeight / rows));
      for (const at of middles(layer)) {
        at.dot.style.setProperty("--k-tap", (Math.hypot(at.x - x, at.y - y) / cell).toFixed(1));
      }
      field.dataset.tap = field.dataset.tap === "a" ? "b" : "a";
    };
    field.addEventListener("click", ripple);
    return () => {
      field.removeEventListener("click", ripple);
      delete field.dataset.tap;
    };
  }, [lens, clickRipple, still, columns, rows]);

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="pulli-field"
      data-lens={lens === "none" ? undefined : lens}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({ className })}
      style={
        {
          "--k-columns": columns,
          "--k-rows": rows,
          "--k-dot-size": `${clamp(dotSize, pulliDotSizes.min, pulliDotSizes.max)}px`,
          "--k-dot": tokenColor(dotColor),
          "--k-wave": pulliWaveSpeeds[waveSpeed],
          "--k-crest": tokenColor(crest),
          ...style,
        } as CSSProperties
      }
    >
      <style href="kolam-pulli" precedence="kolam">
        {pulliKeyframes}
      </style>
      {lens === "none" ? (
        <div ref={grid} aria-hidden="true" className={styles.grid()}>
          {dots.map((ring, index) => (
            <span
              // The dots never move or reorder, so their place is their identity.
              key={index}
              className={styles.dot({
                className: shape === "shapes" ? pulliForms[index % pulliForms.length] : undefined,
                spare: ((index % columns) + Math.floor(index / columns)) % 2 === 1,
              })}
              style={{ "--k-ring": ring, "--k-moment": pulliMoment(index) } as CSSProperties}
            >
              {shape === "glyph" ? characters[index % characters.length] : null}
            </span>
          ))}
        </div>
      ) : (
        <PulliLens
          key={lens}
          box={own}
          look={{
            ...look,
            ...pulliLensWays,
            dotSize: clamp(dotSize, pulliDotSizes.min, pulliDotSizes.max),
            speed: 1 / pulliWaveSpeeds[waveSpeed],
            clickEffect: clickRipple,
          }}
          quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
          onScreen={onScreen}
          still={still}
          paused={paused}
        />
      )}
      {children}
    </div>
  );
}
