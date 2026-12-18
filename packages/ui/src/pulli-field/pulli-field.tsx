"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { tokenColor } from "../../system/color";
import { shareRef, useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { quietKeep, quietRects, quietShare, watchQuietZone } from "../../system/quiet-zone";
import { pulliFieldPresets } from "./presets";
import {
  type PulliFieldProps,
  pulliDotSizes,
  pulliFieldStyles,
  pulliForms,
  pulliKeyframes,
  pulliWaveSpeeds,
} from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A dot's own moment in the cycle, 0 to 1: scattered, and the same on every render. */
const moment = (index: number) => {
  let hash = Math.imul(index + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  return (((hash ^ (hash >>> 13)) >>> 0) % 1000) / 1000;
};

/** Each dot's middle, in px from the grid's corner, and how far it reaches at the crest. */
const middles = (grid: Element) =>
  ([...grid.children] as HTMLElement[]).map((dot) => ({
    dot,
    x: dot.offsetLeft + dot.offsetWidth / 2,
    y: dot.offsetTop + dot.offsetHeight / 2,
    reach: Math.max(dot.offsetWidth, dot.offsetHeight) * 0.8,
  }));

/**
 * A kolam dot grid behind its content, with waves rippling out from the centre: each crest lights
 * the dots in the crest colour (the accent by default), then they settle back to the dot colour.
 * Behind content marked `data-quiet` the dots are softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion every dot rests.
 */
export function PulliField(props: PulliFieldProps) {
  const {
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
  } = withPreset(props, pulliFieldPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = pulliFieldStyles({ shape, effect });
  const middle = [(columns - 1) / 2, (rows - 1) / 2] as const;
  const characters = [...(glyphs.trim() || "+")];
  const dots = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns) - middle[0];
    const y = Math.floor(index / columns) - middle[1];
    return Math.round(Math.hypot(x, y));
  });

  useEffect(() => {
    const [field, layer] = [own.current, grid.current];
    if (!field || !layer) return;
    const padding = clamp(quietPadding, 0, 96);
    const zone = { shape: quietShape, padding, feather: clamp(quietFeather, 0, 240) };
    const colors = [tokenColor(dotColor), tokenColor(crest)];
    return watchQuietZone(field, layer, () => {
      const rects = quietZone === "off" ? [] : quietRects(field, padding);
      const keep = rects.length > 0 ? quietKeep(field, layer, colors, quietZone) : 1;
      // Every dot is measured before any is changed, so the page is laid out once.
      for (const { dot, x, y, reach } of middles(layer)) {
        const share = quietShare(x, y, rects, { ...zone, reach });
        if (share > 0) dot.style.setProperty("--k-quiet", (1 - share * (1 - keep)).toFixed(3));
        else dot.style.removeProperty("--k-quiet");
      }
    });
  }, [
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
  }, [clickRipple, still, columns, rows]);

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="pulli-field"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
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
      <div ref={grid} aria-hidden="true" className={styles.grid()}>
        {dots.map((ring, index) => (
          <span
            // The dots never move or reorder, so their place is their identity.
            key={index}
            className={styles.dot({
              className: shape === "shapes" ? pulliForms[index % pulliForms.length] : undefined,
            })}
            style={{ "--k-ring": ring, "--k-moment": moment(index) } as CSSProperties}
          >
            {shape === "glyph" ? characters[index % characters.length] : null}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
