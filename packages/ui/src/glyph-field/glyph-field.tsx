"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glyphFieldPresets } from "./presets";
import { type GlyphFieldLook, type GlyphFieldProps, glyphFieldStyles } from "./styles";

/**
 * A field of monospace glyphs behind its content that slowly rearranges. `style` changes its colours
 * and rhythm, and with `text` the glyphs gather to spell a word, then scatter again. The word is
 * decoration: put the real heading in the page. Behind content marked `data-quiet` the field is
 * softened, so text there stays readable. It stops off screen and in a hidden tab; with reduced
 * motion it holds one still frame, the word spelled.
 */
export function GlyphField(props: GlyphFieldProps) {
  const {
    style = "calm",
    effect = "none",
    size = 14,
    text = "",
    textPlace = "bottom",
    textColor = "accent",
    color = "faint-foreground",
    color2 = "chart-2",
    color3 = "chart-3",
    strength = 0.8,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, glyphFieldPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = glyphFieldStyles();
  const look: GlyphFieldLook = {
    style,
    effect,
    size: clamp(size, 10, 32),
    text,
    textPlace,
    textColor,
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./glyph-field.engine").then((engine) => engine.createGlyphField),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="glyph-field"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div aria-hidden="true" className={styles.layer()}>
        <canvas ref={canvas} className={styles.canvas()} />
      </div>
      {children}
    </div>
  );
}
