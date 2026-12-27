import { act, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { observeScreen } from "./effects";

/**
 * A 3D scene without a graphics card. A test file mocks two modules with these, because mocks are
 * hoisted above its imports:
 *
 *   vi.mock("three", async (original) => (await import("../../test/scene")).flatThree(original));
 *   vi.mock("../../lib/stage-light/stage-light", async () =>
 *     (await import("../../test/scene")).plainLights());
 */

/** Everything of three.js but the renderer, which only counts what it is asked to draw. */
export const flatThree = async (original: () => Promise<unknown>) => ({
  ...((await original()) as typeof import("three")),
  WebGLRenderer: class {
    domElement: HTMLCanvasElement;
    shadowMap = {};
    constructor({ canvas }: { canvas: HTMLCanvasElement }) {
      this.domElement = canvas;
    }
    setClearColor() {}
    setSize() {}
    setPixelRatio() {}
    getPixelRatio() {
      return 1;
    }
    async compileAsync() {}
    render() {
      drawn.frames += 1;
    }
    dispose() {}
  },
});

/** One white light in place of the four rooms, which need a graphics card to be painted. */
export const plainLights = async () => {
  const { Color, Vector3 } = await vi.importActual<typeof import("three")>("three");
  return {
    createLights: async () => ({
      set: (name: string) => {
        drawn.light = name;
      },
      move: () => false,
      from: new Vector3(-0.4, 0.8, 0.6),
      tint: new Color(1, 1, 1),
      power: 1,
      share: [1, 0, 0, 0],
      release() {},
    }),
  };
};

/** How many frames were drawn, and the room asked for last. */
export const drawn = { frames: 0, light: "" };

let frames: FrameRequestCallback[] = [];
let clock = 1000;

/** Gives the page WebGL2, or takes it away, and a stage of 600 by 480 px. Undone by `endScene`. */
export function startScene({ webgl = true } = {}) {
  Object.assign(drawn, { frames: 0, light: "" });
  frames = [];
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "webgl2" && webgl ? { getExtension: () => ({ loseContext() {} }) } : null) as never);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(480);
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
}

export function endScene() {
  observeScreen.reset();
  vi.restoreAllMocks();
}

/** Whether the scene has asked for another frame. */
export const waitsToDraw = () => frames.length > 0;

/** Lets the scene run for this long, a sixtieth of a second at a time. */
export const run = (seconds: number) =>
  act(async () => {
    for (let left = seconds; left > 0; left -= 1 / 60) {
      const now = frames;
      frames = [];
      clock += 1000 / 60;
      for (const frame of now) frame(clock);
    }
  });

/** Scrolls the item into view and waits for its first frame. */
export async function showScene(root: HTMLElement) {
  await act(async () => {
    for (const element of [root, ...root.querySelectorAll("*")]) observeScreen.show(element);
  });
  await waitFor(
    async () => {
      await run(1 / 60);
      if (!root.querySelector('[data-part="canvas"][data-state="ready"]'))
        throw new Error("The scene has not been drawn.");
    },
    { timeout: 10_000 },
  );
}

/** The browser takes the drawing context away. */
export const loseContext = (root: HTMLElement) =>
  act(async () => {
    root.querySelector("canvas")?.dispatchEvent(new Event("webglcontextlost"));
  });
