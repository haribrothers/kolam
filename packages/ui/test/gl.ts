import { vi } from "vitest";
import type { z } from "zod";
import type { BackgroundScene, CreatePainter } from "../lib/background/background";
import { quietZoneDefaults } from "./quiet";

/**
 * A WebGL2 that draws nothing: every call answers, every shader compiles, and the uniforms a
 * painter sets are kept by name. A 2D canvas beside it takes every call too. Undone by
 * `vi.restoreAllMocks()`.
 */
export function recordGl() {
  const log = {
    draws: 0,
    instances: 0,
    /** Corners of the last strip, or of the last run of triangles other than one that covers a whole sheet. */
    corners: 0,
    /** How many points the last draw of points had. */
    points: 0,
    uniforms: {} as Record<string, number[]>,
    sources: [] as string[],
    /** The last numbers a painter sent as a texture. */
    numbers: new Float32Array(0) as Float32Array,
  };
  const names: string[] = [];
  const gl = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name === "getProgramParameter")
          return (_program: unknown, what: string) =>
            what === "ACTIVE_UNIFORMS" ? names.length : true;
        // Both of a program's shaders name the uniforms it has.
        if (name === "createProgram")
          return () => {
            names.length = 0;
            return {};
          };
        if (name === "shaderSource")
          return (_shader: unknown, source: string) => {
            log.sources.push(source);
            for (const [, type, list] of source.matchAll(/^uniform (\w+) ([^;]+);/gm))
              for (const one of (list ?? "").split(","))
                names.push(`${type} ${one.trim().replace(/\[.*/, "")}`);
          };
        if (name === "getActiveUniform")
          return (_program: unknown, index: number) => {
            const [type, own] = (names[index] ?? "").split(" ");
            const types: Record<string, string> = {
              float: "FLOAT",
              int: "INT",
              vec2: "FLOAT_VEC2",
              vec3: "FLOAT_VEC3",
              vec4: "FLOAT_VEC4",
              sampler2D: "SAMPLER_2D",
            };
            return { name: own, type: types[type ?? ""] };
          };
        if (name === "getUniformLocation") return (_program: unknown, own: string) => own;
        if (/^uniform\d[fi]v$/.test(name))
          return (own: string, value: number[]) => {
            log.uniforms[own] = [...value];
          };
        if (name === "texImage2D")
          return (...told: unknown[]) => {
            const last = told.at(-1);
            if (last instanceof Float32Array) log.numbers = last;
          };
        if (name === "drawArraysInstanced")
          return (...told: number[]) => {
            log.draws++;
            log.instances = told[3] ?? 0;
          };
        if (name === "drawArrays")
          return (kind: unknown, _first: number, count: number) => {
            log.draws++;
            if (kind === "POINTS") log.points = count;
            if (kind === "TRIANGLES" && count > 3) log.corners = count;
            if (kind === "TRIANGLE_STRIP") log.corners = count;
          };
        if (/^draw(Arrays|Elements)/.test(name)) return () => void log.draws++;
        if (name === "isContextLost") return () => false;
        if (name === "getSyncParameter") return () => "SIGNALED";
        // Constants answer with their own name, methods with something to hold on to.
        return /^[A-Z0-9_]+$/.test(name) ? name : () => ({});
      },
    },
  );
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (target, name: string) => {
      if (name in target) return target[name];
      // Every pixel it reads is full.
      if (name === "getImageData")
        return (_x: number, _y: number, width: number, height: number) => ({
          data: new Uint8ClampedArray(width * height * 4).fill(255),
        });
      return () => ({ width: 10, addColorStop() {} });
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "2d" ? pen : gl) as never);
  return log;
}

/** A shader painter at work in an 800 × 400 box, with the item's defaults unless told otherwise. */
export function shaderAt<S extends object>(
  create: CreatePainter<S>,
  controls: z.ZodType,
  look: Partial<S> = {},
  around: Partial<BackgroundScene<S>> = {},
) {
  const log = recordGl();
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
      colors: painter.colors(settings).map((_, index) => [index * 40, 90, 200 - index * 40]),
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
  return {
    painter,
    scene,
    log,
    /** Moves on by `seconds` in steps of a fiftieth, draws, and returns the shader's uniforms. */
    play(seconds: number) {
      for (let step = 0; step < Math.round(seconds * 50); step++) painter.advance(0.02, scene);
      painter.draw(scene);
      return log.uniforms;
    },
  };
}
