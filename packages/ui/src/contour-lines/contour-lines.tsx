"use client";

import { type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { contourLinesHomes, contourLinesPresets } from "./presets";
import {
  type ContourLinesLook,
  type ContourLinesProps,
  contourLinesColors,
  contourLinesDefaults,
  contourLinesStyles,
  contourPaths,
} from "./styles";

/** Each view's drawing, fetched when the view is first shown. */
const contourEngines = {
  landscape: () =>
    import("./contour-lines-landscape.engine").then((engine) => engine.createLandscape),
  map: () => import("./contour-lines-map.engine").then((engine) => engine.createMap),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const contourLimits: Readonly<Record<string, readonly [number, number]>> = {
  lines: [8, 60],
  lineWidth: [0.5, 3],
  scale: [0.3, 3],
  elevation: [0, 2],
  tilt: [0, 80],
  brightness: [0.2, 2],
  speed: [0, 3],
  change: [0, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: ContourLinesLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one view draws on. Each gets a canvas of its own, so neither inherits the other's. */
function ContourDrawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = contourLinesStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, contourEngines[look.view], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  const colors = contourLinesColors(look);
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, colors, quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <svg
          data-fallback=""
          aria-hidden="true"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          fill="var(--background)"
          className={styles.fallback()}
          style={{ opacity: look.opacity }}
        >
          {contourPaths(look).map(({ d, high, strong }) => (
            <path
              key={d}
              d={d}
              stroke={`color-mix(in oklab, ${colors[1]} ${high}%, ${colors[0]})`}
              strokeWidth={look.lineWidth * (strong ? 1.8 : 1)}
              opacity={strong ? 1 : 0.65}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * Land drawn only in its contour lines, with WebGL2 in theme colours: hills that recede to a
 * horizon, or with `view="map"` the same land from straight above. It drifts and slowly changes
 * shape, rises and lights up under the pointer, and a click sends a ring of light over it. Behind
 * content marked `data-quiet` it is softened, so text there stays readable. It stops off screen
 * and in a hidden tab; with reduced motion it holds one still frame, and without WebGL2 a still
 * SVG shows in the same colours.
 */
export function ContourLines(props: ContourLinesProps) {
  const asked: Omit<ContourLinesProps, "preset"> = withPreset<ContourLinesProps>(
    props,
    contourLinesPresets,
  );
  // What is left open comes from the preset made for the view.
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
  } = withPreset<ContourLinesProps>(
    { ...asked, preset: contourLinesHomes[asked.view ?? "landscape"] },
    contourLinesPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look, others } = splitLook(rest, contourLinesDefaults, contourLimits);

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="contour-lines"
      data-view={look.view}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={contourLinesStyles().root({ className })}
    >
      <ContourDrawing
        key={look.view}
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
