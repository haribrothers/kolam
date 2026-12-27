// Draws any moment of it at any size, for the site's downloads. Never installed.
import type { BackgroundPainter } from "../../lib/background/background";
import { createChrome } from "./fluid-chrome.engine";
import { createEther } from "./fluid-ether.engine";
import { createFerro } from "./fluid-ferro.engine";
import { createHeat } from "./fluid-heat.engine";
import { createMolten } from "./fluid-molten.engine";
import { createRangoli } from "./fluid-rangoli.engine";
import { type FluidLook, fluidColors } from "./styles";

const looks = {
  ether: createEther,
  rangoli: createRangoli,
  molten: createMolten,
  chrome: createChrome,
  ferro: createFerro,
  heat: createHeat,
};

/** A painter that becomes the look its settings name when it is first given a scene. */
export const createFrame = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<FluidLook> | undefined => {
  if (!document.createElement("canvas").getContext("webgl2")) return undefined;
  let painter: BackgroundPainter<FluidLook> | undefined;
  return {
    colors: fluidColors,
    ownQuiet: true,
    prepare(scene) {
      painter ??= looks[scene.settings.look](canvas);
      if (!painter) throw new Error("This browser can't draw the fluid.");
      painter.prepare?.(scene);
    },
    advance: (seconds, scene) => painter?.advance(seconds, scene),
    draw: (scene) => painter?.draw(scene),
    save: () => painter?.save(),
    restore: (moment, scene) => painter?.restore(moment, scene),
    release: () => painter?.release?.(),
  };
};
