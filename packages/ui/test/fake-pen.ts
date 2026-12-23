import { vi } from "vitest";

/** One call a drawing made on the stand-in canvas, with the look it had at the time. */
export interface Drawn {
  name: string;
  args: unknown[];
  fill: unknown;
  mode: unknown;
}

/**
 * jsdom has no canvas. This stand-in takes every drawing call, notes it, and gives back a picture
 * that goes from dark on its left to light on its right, so a drawing can be followed by its calls.
 */
export function fakeCanvas(): Drawn[] {
  const calls: Drawn[] = [];
  const pens = new WeakMap<HTMLCanvasElement, unknown>();
  const picture = (width: number, height: number, lit = false) => {
    const data = new Uint8ClampedArray(width * height * 4);
    if (lit)
      for (let i = 0; i < width * height; i++)
        data.fill(Math.round((255 * (i % width)) / Math.max(1, width - 1)), i * 4, i * 4 + 3);
    if (lit) for (let i = 3; i < data.length; i += 4) data[i] = 255;
    return { width, height, data };
  };
  const penOf = (canvas: HTMLCanvasElement) => {
    const state: Record<string | symbol, unknown> = { canvas, globalAlpha: 1 };
    return new Proxy(state, {
      get(own, name) {
        if (name in own) return own[name];
        return (...args: unknown[]) => {
          calls.push({
            name: String(name),
            args,
            fill: own.fillStyle,
            mode: own.globalCompositeOperation,
          });
          if (name === "getImageData") return picture(args[2] as number, args[3] as number, true);
          if (name === "createImageData") return picture(args[0] as number, args[1] as number);
          if (name === "measureText") return { width: 40 };
          if (/^create.*Gradient$/.test(String(name))) return { addColorStop() {} };
          return undefined;
        };
      },
      set(own, name, value) {
        own[name] = value;
        return true;
      },
    });
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
    kind: string,
  ) {
    if (kind !== "2d") return null;
    if (!pens.has(this)) pens.set(this, penOf(this));
    return pens.get(this);
  } as never);
  return calls;
}

/** Frames that come only when the test asks for them. */
export function handFrames() {
  let next = 1;
  let now = 0;
  const waiting = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    waiting.set(next, run);
    return next++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => waiting.delete(id));
  return {
    /** How many frames are asked for: none when everything rests. */
    waiting: () => waiting.size,
    /** Runs so many seconds of frames, or until nothing asks for one. Says how many ran. */
    run(seconds: number) {
      let ran = 0;
      for (const end = now + seconds * 1000; now < end && waiting.size > 0; ran++) {
        now += 16;
        const due = [...waiting.values()];
        waiting.clear();
        for (const one of due) one(now);
      }
      return ran;
    },
  };
}
