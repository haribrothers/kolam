"use client";

import { useRef } from "react";
import { useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { offInContrast } from "../../system/plain";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Card } from "../card";
import { edgeTracePresets } from "./presets";
import {
  type EdgePointer,
  type EdgeTraceProps,
  edgeTraceDefaults,
  edgeTraceRoom,
  edgeTraceStyles,
} from "./styles";

const edgeTraceLimits: Readonly<Record<string, readonly [number, number]>> = {
  thickness: [1, 4],
  tail: [0.1, 0.8],
  lap: [2, 20],
};

/** The light has no text to keep clear of: it never leaves the edge. */
const noQuiet = {
  quietZone: "off",
  quietPadding: 0,
  quietFeather: 0,
  quietShape: "box",
} as const;

/**
 * A card with a light that travels round its edge, like a kolam's line round its dots. `beam` is a
 * light with a tail, `electric` a crackling line that surges near the pointer and throws a few
 * sparks, and `star` a small star with a trail of dust. It is drawn over the card's border and
 * takes no space. It stops off screen; with reduced motion it holds still, and in high contrast
 * the card keeps its own border alone.
 */
export function EdgeTrace(props: EdgeTraceProps) {
  const { children, onPointerMove, onPointerLeave, ref, ...rest } = withPreset<EdgeTraceProps>(
    props,
    edgeTracePresets,
  );
  const { look, others } = splitLook(rest, edgeTraceDefaults, edgeTraceLimits);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<EdgePointer>({ x: 0, y: 0, inside: false });
  const still = useStill(own);
  const running = useOnScreen(own);
  const styles = edgeTraceStyles();
  const { canvas } = useBackground(
    layer,
    () =>
      import("./edge-trace.engine").then(
        ({ createEdge }) =>
          (surface: HTMLCanvasElement) =>
            createEdge(surface, pointer.current, edgeTraceRoom),
      ),
    { settings: look, quiet: noQuiet, running, still },
  );
  return (
    <Card
      {...others}
      ref={shareRef(own, ref)}
      data-card="edge-trace"
      data-trace={look.style}
      data-still={still ? "" : undefined}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const box = event.currentTarget.getBoundingClientRect();
        pointer.current.x = event.clientX - box.left;
        pointer.current.y = event.clientY - box.top;
        pointer.current.inside = event.pointerType !== "touch";
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        pointer.current.inside = false;
      }}
    >
      {children}
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer({ className: offInContrast })}
        style={{ inset: -edgeTraceRoom }}
      >
        <canvas ref={canvas} className={styles.canvas()} />
      </div>
    </Card>
  );
}
