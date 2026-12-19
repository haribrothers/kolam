"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { imageRipplePresets } from "./presets";
import { type ImageRippleLook, type ImageRippleProps, imageRippleStyles } from "./styles";

/** It has no words on top of it, so it has no quiet zone. */
const quiet = {
  quietZone: "off",
  quietPadding: 0,
  quietFeather: 0,
  quietShape: "box",
} as const;

/**
 * An image, or a heading with `target="text"`, that ripples like water where the pointer moves over
 * it and settles within 1.2 s. The real image or text stays in the page under the drawing, so it is
 * all that shows with reduced motion and without WebGL2. It stops off screen and in a hidden tab.
 */
export function ImageRipple(props: ImageRippleProps) {
  const {
    target = "image",
    src = "",
    alt = "",
    text = "Monsoon",
    as: Text = "span",
    style = "ripple",
    strength = 1,
    size = 160,
    className,
    ref,
    ...rest
  } = withPreset(props, imageRipplePresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = imageRippleStyles();
  const look: ImageRippleLook = {
    target,
    src,
    text,
    style,
    strength: clamp(strength, 0, 2),
    size: clamp(size, 40, 400),
  };
  const { canvas, failed } = useBackground(
    own,
    () => import("./image-ripple.engine").then((engine) => engine.createImageRipple),
    { settings: look, quiet, running: onScreen, still },
  );
  const plain = failed ? { "data-fallback": "" } : {};

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="image-ripple"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className: ["group/ripple", className] })}
    >
      {target === "text" ? (
        <Text {...plain} data-ripple="" className={styles.text()}>
          {text}
        </Text>
      ) : (
        <img {...plain} data-ripple="" src={src} alt={alt} className={styles.image()} />
      )}
      <div aria-hidden="true" className={styles.layer()}>
        {failed || still ? null : <canvas ref={canvas} className={styles.canvas()} />}
      </div>
    </div>
  );
}
