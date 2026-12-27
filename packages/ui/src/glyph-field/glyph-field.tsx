"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glyphFieldHomes, glyphFieldPresets } from "./presets";
import {
  type GlyphFieldLook,
  type GlyphFieldProps,
  glyphFieldColors,
  glyphFieldDefaults,
  glyphFieldStill,
  glyphFieldStyles,
} from "./styles";

/** Each style's drawing, fetched when the style is first shown. */
const glyphEngines = {
  terminal: () => import("./glyph-field-terminal.engine").then((engine) => engine.createTerminal),
  gradient: () => import("./glyph-field-gradient.engine").then((engine) => engine.createGradient),
  neon: () => import("./glyph-field-neon.engine").then((engine) => engine.createNeon),
  letters: () => import("./glyph-field-letters.engine").then((engine) => engine.createLetters),
  calm: () => import("./glyph-field-calm.engine").then((engine) => engine.createCalm),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const glyphLimits: Readonly<Record<string, readonly [number, number]>> = {
  size: [6, 48],
  density: [0.5, 1.5],
  spacing: [0.6, 2],
  scale: [0.3, 3],
  depth: [0, 2],
  tilt: [-60, 60],
  roll: [-180, 180],
  viewAngle: [20, 110],
  textSize: [0.4, 2],
  textWaveSpeed: [0, 3],
  brightness: [0.2, 2],
  speed: [0, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: GlyphFieldLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one style draws on. Each gets a canvas of its own, so none inherits another's. */
function GlyphDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = glyphFieldStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, glyphEngines[look.style], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, glyphFieldColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback({ place: look.textPlace })}>
          <div className={styles.glyphs()} style={glyphFieldStill(look)} />
          {look.text.trim() ? (
            <span className={styles.word()} style={{ color: glyphFieldColors(look).at(-1) }}>
              {[...look.text].slice(0, 12).join("")}
            </span>
          ) : null}
        </div>
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A field of glyphs behind its content, drawn with WebGL2 in theme colours. `style` picks one of
 * five: lit shapes on an old curved screen, one glow printed in glyphs, a deep cloud of lit
 * glyphs, rows of changing letters, or a quiet field. Glyphs near the pointer light up and change,
 * and a click sends a disturbance through them. With `text` they gather to spell a word, then
 * scatter again; the word is decoration, so put the real heading in the page. Behind content
 * marked `data-quiet` the field is softened, so text there stays readable. It stops off screen and
 * in a hidden tab; with reduced motion it holds one still frame, the word spelled, and without
 * WebGL2 a still CSS version shows.
 */
export function GlyphField(props: GlyphFieldProps) {
  const asked: Omit<GlyphFieldProps, "preset"> = withPreset<GlyphFieldProps>(
    props,
    glyphFieldPresets,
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
  } = withPreset<GlyphFieldProps>(
    { ...asked, preset: glyphFieldHomes[asked.style ?? "terminal"] },
    glyphFieldPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, glyphFieldDefaults, glyphLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="glyph-field"
      data-glyphs={look.style}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={glyphFieldStyles().root({ className })}
    >
      <GlyphDrawing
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
