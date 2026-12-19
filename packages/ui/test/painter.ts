import { vi } from "vitest";
import type { z } from "zod";
import type { BackgroundScene, CreatePainter, Rgb } from "../lib/background/background";
import { quietZoneDefaults } from "./quiet";

/** One call a painter made on its canvas, and the pen's opacity, colours and line width then. */
export interface Drawn {
  name: string;
  args: number[];
  alpha: number;
  fill: string;
  stroke: string;
  width: number;
}

/** A 2D canvas that draws nothing and writes down every call, with the pen as it was. */
export function recordCanvas() {
  const calls: Drawn[] = [];
  const gradient = { addColorStop() {} };
  const pen: Record<string, unknown> = {
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
  };
  const context = new Proxy(pen, {
    get(target, name: string) {
      if (name in target) return target[name];
      return (...args: number[]) => {
        calls.push({
          name,
          args,
          alpha: Number(target.globalAlpha),
          fill: String(target.fillStyle),
          stroke: String(target.strokeStyle),
          width: Number(target.lineWidth),
        });
        if (name === "createImageData")
          return { data: new Uint8ClampedArray((args[0] ?? 1) * (args[1] ?? 1) * 4) };
        if (name.startsWith("create")) return gradient;
        if (name === "measureText") return { width: 10 };
        // Everything is drawn on, as far as a painter that reads its pixels back can tell.
        if (name === "getImageData")
          return { data: new Uint8ClampedArray((args[2] ?? 1) * (args[3] ?? 1) * 4).fill(255) };
        return undefined;
      };
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "2d" ? context : null) as never);
  class Path {
    constructor(readonly d = "") {}
    moveTo() {}
    lineTo() {}
    bezierCurveTo() {}
    quadraticCurveTo() {}
    arc() {}
    ellipse() {}
    rect() {}
    closePath() {}
    addPath() {}
  }
  vi.stubGlobal("Path2D", Path);
  return calls;
}

/** The colours a test's palette gives a painter, in the order it asks: each one different. */
export const testColors: Rgb[] = [
  [200, 60, 30],
  [30, 140, 130],
  [220, 170, 40],
  [60, 70, 170],
  [150, 30, 70],
  [90, 90, 90],
];

/** A painter at work in an 800 × 400 box, with the item's defaults unless told otherwise. */
export function painterAt<S extends object>(
  create: CreatePainter<S>,
  controls: z.ZodType,
  look: Partial<S> = {},
  around: Partial<BackgroundScene<S>> = {},
) {
  const calls = recordCanvas();
  const painter = create(document.createElement("canvas"));
  if (!painter) throw new Error("no painter");
  const settings = { ...(controls.parse({}) as S), ...look };
  const scene: BackgroundScene<S> = {
    settings,
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [90, 90, 90],
      dark: false,
      colors: painter.colors(settings).map((_, index) => testColors[index % 6] as Rgb),
    },
    width: 800,
    height: 400,
    ratio: 1,
    rtl: false,
    still: false,
    coarse: false,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    quiet: { props: quietZoneDefaults, rects: [] },
    ...around,
  };
  painter.prepare?.(scene);
  return {
    painter,
    scene,
    calls,
    /** Moves on by `seconds` in steps of a fiftieth. */
    play(seconds: number) {
      for (let step = 0; step < Math.round(seconds * 50); step++) painter.advance(0.02, scene);
    },
    /** Draws once and returns what that drew. */
    draw(name?: string) {
      calls.length = 0;
      painter.draw(scene);
      return calls.filter((call) => !name || call.name === name);
    },
  };
}
