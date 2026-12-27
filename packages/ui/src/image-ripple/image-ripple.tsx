"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useBackground } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { imageRippleHomes, imageRipplePresets } from "./presets";
import {
  type ImageRippleLook,
  type ImageRippleProps,
  imageRippleDefaults,
  imageRippleLimits,
  imageRippleStyles,
} from "./styles";

/** Each style's drawing, fetched when it is first shown. */
const rippleEngines = {
  ripple: () => import("./image-ripple-ripple.engine").then((engine) => engine.createRipple),
  grid: () => import("./image-ripple-grid.engine").then((engine) => engine.createGrid),
  turbulence: () =>
    import("./image-ripple-turbulence.engine").then((engine) => engine.createTurbulence),
  text: () => import("./image-ripple-text.engine").then((engine) => engine.createText),
};

/** It has no words on top of it, so it has no quiet zone. */
const quiet = { quietZone: "off", quietPadding: 0, quietFeather: 0, quietShape: "box" } as const;

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: ImageRippleLook;
  kind: keyof typeof rippleEngines;
  running: boolean;
  still: boolean;
  onFail: (failed: boolean) => void;
}

/** The canvas one style draws on. Each gets its own, so none inherits another's. */
function RippleDrawing({ box, look, kind, running, still, onFail }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  // Torn pieces that may fly over the page get a layer that reaches round the card.
  const room = kind === "turbulence" && look.reach === "page";
  const { canvas, failed } = useBackground(room ? layer : box, rippleEngines[kind], {
    settings: look,
    quiet,
    running,
    still,
  });
  useEffect(() => onFail(failed), [failed, onFail]);
  return (
    <div
      ref={layer}
      aria-hidden="true"
      className={imageRippleStyles().layer({ className: room && "pointer-events-auto -inset-12" })}
    >
      {failed || still ? null : <canvas ref={canvas} className={imageRippleStyles().canvas()} />}
    </div>
  );
}

/**
 * An image that answers the pointer, or a heading with `target="text"`. `style` picks how: a pool
 * whose swells fold the picture like marbled paper, square blocks that step out of line, or a card
 * whose edges tear and heal; a heading bends like glass. The real image or text stays in the page
 * under the drawing, so it is all that shows with reduced motion and without WebGL2. It stops off
 * screen and in a hidden tab.
 */
export function ImageRipple(props: ImageRippleProps) {
  const asked = withPreset<ImageRippleProps>(props, imageRipplePresets);
  // What is left open comes from the preset made for the style.
  const home = asked.target === "text" ? "text" : (asked.style ?? "ripple");
  const {
    alt = "",
    as: Text = "span",
    paused = false,
    className,
    ref,
    ...rest
  } = withPreset<ImageRippleProps>(
    { ...asked, preset: imageRippleHomes[home] },
    imageRipplePresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = imageRippleStyles();
  const { look, others } = splitLook(rest, imageRippleDefaults, imageRippleLimits);
  const kind = look.target === "text" ? "text" : look.style;
  const [failed, setFailed] = useState(false);
  const plain = failed ? { "data-fallback": "" } : {};

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="image-ripple"
      data-ripple-style={kind}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({
        className: [
          "group/ripple",
          !(kind === "turbulence" && look.reach === "page") && "overflow-hidden",
          className,
        ],
      })}
    >
      {look.target === "text" ? (
        <Text
          {...plain}
          data-ripple=""
          className={styles.text()}
          style={{ color: tokenColor(look.color) }}
        >
          {look.text}
        </Text>
      ) : (
        <img {...plain} data-ripple="" src={look.src} alt={alt} className={styles.image()} />
      )}
      <RippleDrawing
        key={kind}
        box={own}
        look={look}
        kind={kind}
        running={onScreen && !paused}
        still={still}
        onFail={setFailed}
      />
    </div>
  );
}
