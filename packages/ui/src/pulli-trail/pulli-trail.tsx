"use client";

import { useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useCoarsePointer } from "../../system/pointer-canvas";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliTrailPresets } from "./presets";
import {
  type PulliTrailLook,
  type PulliTrailProps,
  pulliTrailDefaults,
  pulliTrailLimits,
  pulliTrailSizes,
  pulliTrailStyles,
} from "./styles";

type Trail = import("./pulli-trail.engine").Trail;

/** Each style's drawing, fetched when it is first shown. */
const engines = {
  pulli: () => import("./pulli-trail-pulli.engine").then((engine) => engine.createPulli),
  thread: () => import("./pulli-trail-thread.engine").then((engine) => engine.createThread),
  glow: () => import("./pulli-trail-glow.engine").then((engine) => engine.createGlow),
  smoke: () => import("./pulli-trail-smoke.engine").then((engine) => engine.createSmoke),
  swarm: () => import("./pulli-trail-swarm.engine").then((engine) => engine.createSwarm),
  blob: () => import("./pulli-trail-blob.engine").then((engine) => engine.createBlob),
  pixel: () => import("./pulli-trail-pixel.engine").then((engine) => engine.createPixel),
  image: () => import("./pulli-trail-image.engine").then((engine) => engine.createImage),
  ribbon: () => import("./pulli-trail-ribbon.engine").then((engine) => engine.createRibbon),
  text: () => import("./pulli-trail-text.engine").then((engine) => engine.createText),
  cross: () => import("./pulli-trail-cross.engine").then((engine) => engine.createCross),
};
const starter = () => import("./pulli-trail.engine").then((engine) => engine.startTrail);

/** The canvas one style draws on. Each gets its own, so none inherits another's. */
function Drawing({
  look,
  running,
  onFail,
}: {
  look: PulliTrailLook;
  running: boolean;
  onFail: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const trail = useRef<Trail | null>(null);
  const latest = useRef({ look, running, onFail });
  latest.current = { look, running, onFail };
  const [seen, setSeen] = useState(false);
  if (running && !seen) setSeen(true);
  const { style } = look;

  useEffect(() => {
    const surface = canvas.current;
    const layer = surface?.parentElement;
    const section = layer?.parentElement;
    if (!seen || !surface || !layer || !section) return;
    let stopped = false;
    const fail = () => {
      if (!stopped) latest.current.onFail();
    };
    surface.addEventListener("webglcontextlost", fail);
    Promise.all([starter(), engines[style]()]).then(([start, create]) => {
      if (stopped) return;
      const made = start(section, layer, surface, create, latest.current.look);
      if (!made) return fail();
      trail.current = made;
      made.images(pictures.current);
      made.run(latest.current.running);
    }, fail);
    return () => {
      stopped = true;
      surface.removeEventListener("webglcontextlost", fail);
      trail.current?.stop();
      trail.current = null;
    };
  }, [seen, style]);

  const key = JSON.stringify(look);
  useEffect(() => {
    if (key) trail.current?.update(latest.current.look);
  }, [key]);
  useEffect(() => trail.current?.run(running), [running]);

  // The pictures load when the section is first seen, so the first one dropped is ready.
  const pictures = useRef<HTMLImageElement[]>([]);
  const addresses = style === "image" && seen ? look.images.join("\n") : "";
  useEffect(() => {
    let wanted = true;
    pictures.current = [];
    trail.current?.images([]);
    for (const address of addresses ? addresses.split("\n") : []) {
      const image = new Image();
      image.src = address;
      image.decode?.().then(
        () => {
          if (!wanted) return;
          pictures.current = [...pictures.current, image];
          trail.current?.images(pictures.current);
        },
        // One that doesn't load is left out.
        () => {},
      );
    }
    return () => {
      wanted = false;
    };
  }, [addresses]);

  return <canvas ref={canvas} className={pulliTrailStyles().canvas()} />;
}

/**
 * Something that trails the pointer over the section it is put in: pulli dots that join into a
 * short kolam line, or one of ten other styles. Put it in a section with `position: relative`; it
 * fills it, lies over what comes before it and takes no clicks. The system pointer always stays. It
 * draws nothing on a touch screen or with reduced motion, and stops when the pointer rests or
 * leaves, off screen and in a hidden tab.
 */
export function PulliTrail(props: PulliTrailProps) {
  const { className, ref, ...rest } = withPreset<PulliTrailProps>(props, pulliTrailPresets);
  const { look, others } = splitLook(
    { ...rest, size: rest.size ?? pulliTrailSizes[rest.style ?? "pulli"] },
    pulliTrailDefaults,
    pulliTrailLimits,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const coarse = useCoarsePointer();
  const onScreen = useOnScreen(own);
  const [failed, setFailed] = useState(false);
  // Smoke and the drop need WebGL2. Without it, light follows the pointer instead.
  const plain = failed && (look.style === "smoke" || look.style === "blob");
  const shown = plain ? { ...look, style: "glow" as const, size: pulliTrailSizes.glow } : look;

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      aria-hidden="true"
      data-slot="pulli-trail"
      data-trail={look.style}
      data-fallback={plain ? "" : undefined}
      data-still={still ? "" : undefined}
      className={pulliTrailStyles().root({ className })}
    >
      {still || coarse ? null : (
        <Drawing key={shown.style} look={shown} running={onScreen} onFail={() => setFailed(true)} />
      )}
    </div>
  );
}
