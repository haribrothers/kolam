// Draws any moment of it at any size, for the site's downloads. Never installed.
import type { BackgroundPainter } from "../../lib/background/background";
import { createCloth } from "./pulli-relief-cloth.engine";
import { createCloud } from "./pulli-relief-cloud.engine";
import { createFlat } from "./pulli-relief-flat.engine";
import { createPond } from "./pulli-relief-pond.engine";
import { createSea } from "./pulli-relief-sea.engine";
import { type PulliReliefLook, pulliReliefColors } from "./styles";

const surfaces = {
  cloth: createCloth,
  sea: createSea,
  pond: createPond,
  cloud: createCloud,
  flat: createFlat,
};

/** A painter that takes the surface its settings name when it is first given a scene. */
export const createFrame = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<PulliReliefLook> | undefined => {
  if (!document.createElement("canvas").getContext("webgl2")) return undefined;
  let painter: BackgroundPainter<PulliReliefLook> | undefined;
  return {
    colors: pulliReliefColors,
    ownQuiet: true,
    prepare(scene) {
      painter ??= surfaces[scene.settings.surface](canvas);
      if (!painter) throw new Error("This browser can't draw the relief.");
      painter.prepare?.(scene);
    },
    advance: (seconds, scene) => painter?.advance(seconds, scene),
    draw: (scene) => painter?.draw(scene),
    save: () => painter?.save(),
    restore: (moment, scene) => painter?.restore(moment, scene),
    release: () => painter?.release?.(),
  };
};
