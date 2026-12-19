"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { spectrumPresets } from "./presets";
import {
  type SpectrumLook,
  type SpectrumProps,
  spectrumColors,
  spectrumStill,
  spectrumStyles,
} from "./styles";

/**
 * A beam of light that splits into the theme's chart colours behind its content, drawn with WebGL2.
 * Behind content marked `data-quiet` it is softened, so text there stays readable. It stops off
 * screen and in a hidden tab; with reduced motion it holds one still frame. Without WebGL2 it shows a
 * still CSS version.
 */
export function Spectrum(props: SpectrumProps) {
  const {
    style = "refract",
    spread = 0.5,
    position = 0.25,
    softness = 0.4,
    color = "chart-5",
    color2 = "chart-1",
    color3 = "chart-4",
    color4 = "chart-2",
    color5 = "chart-3",
    strength = 0.85,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, spectrumPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = spectrumStyles();
  const look: SpectrumLook = {
    style,
    spread: clamp(spread, 0.1, 1),
    position: clamp(position, 0, 1),
    softness: clamp(softness, 0, 1),
    color,
    color2,
    color3,
    color4,
    color5,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./spectrum.engine").then((engine) => engine.createSpectrum),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, spectrumColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="spectrum"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={spectrumStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
