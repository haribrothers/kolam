import type { FromGifWorker, ToGifWorker } from "./gif.worker";
import type { FrameSize } from "./options";
import { type Capture, drawClip } from "./render";

/** A frame's time in a GIF, which counts in hundredths of a second, so they add up to the rate. */
export const gifDelay = (index: number, fps: number): number =>
  10 * (Math.round(((index + 1) * 100) / fps) - Math.round((index * 100) / fps));

const pixelsOf = (canvas: HTMLCanvasElement) =>
  (canvas.getContext("2d") as CanvasRenderingContext2D).getImageData(
    0,
    0,
    canvas.width,
    canvas.height,
  ).data;

/** How many pixels of each sampled frame go into the palette. */
const sampled = 16_000;

/**
 * Evenly spread pixels of a frame, as they are. A smaller copy of the frame would blend a thin
 * line or a dot into its ground, and the palette would miss its colour.
 */
export function spreadPixels(
  frame: Uint8ClampedArray,
  width: number,
  most = sampled,
): Uint8ClampedArray {
  const count = frame.length / 4;
  let step = Math.max(1, Math.floor(count / most));
  // A step that shares a factor with the width would read the same columns in every row.
  const shares = (a: number, b: number): number => (b === 0 ? a : shares(b, a % b));
  while (step > 1 && shares(width, step) > 1) step++;
  const picked = new Uint8ClampedArray(Math.ceil(count / step) * 4);
  for (let from = 0, to = 0; from < count; from += step, to += 4)
    picked.set(frame.subarray(from * 4, from * 4 + 4), to);
  return picked;
}

/** Pixels across the whole clip, for a palette that fits all of it. */
async function sampleColours(
  capture: Capture,
  size: FrameSize,
  seconds: number,
  signal: AbortSignal,
) {
  const samples: Uint8ClampedArray[] = [];
  await drawClip(
    capture,
    size,
    { seconds, fps: 4 },
    (canvas) => {
      samples.push(spreadPixels(pixelsOf(canvas), canvas.width));
    },
    signal,
  );
  const pixels = new Uint8ClampedArray(samples.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const sample of samples) {
    pixels.set(sample, at);
    at += sample.length;
  }
  return pixels;
}

/** A GIF that plays over and over, in one palette of 256 colours. */
export async function makeGif(
  capture: Capture,
  size: FrameSize,
  clip: { seconds: number; fps: number },
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const worker = new Worker(new URL("./gif.worker.ts", import.meta.url), { type: "module" });
  const ask = (message: ToGifWorker, transfer: Transferable[] = []) =>
    new Promise<FromGifWorker>((done, fail) => {
      worker.onmessage = ({ data }: MessageEvent<FromGifWorker>) => done(data);
      worker.onerror = () => fail(new Error("The GIF couldn't be written."));
      worker.postMessage(message, transfer);
    });
  try {
    const colours = await sampleColours(capture, size, clip.seconds, signal);
    await ask({ kind: "colours", pixels: colours }, [colours.buffer]);
    await drawClip(
      capture,
      size,
      clip,
      async (canvas, index, frames) => {
        const pixels = pixelsOf(canvas);
        const delay = gifDelay(index, clip.fps);
        await ask({ kind: "frame", pixels, ...size, delay }, [pixels.buffer]);
        onProgress((index + 1) / frames);
      },
      signal,
    );
    const file = await ask({ kind: "end" });
    if (file.kind !== "file") throw new Error("The GIF is empty.");
    return new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: "image/gif" });
  } finally {
    worker.terminate();
  }
}
