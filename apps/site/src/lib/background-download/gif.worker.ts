// Writes a GIF away from the page, so the page stays quick. It gets the colours' sample first, then
// every frame in turn, and answers each with a message, the last one with the file.
import { applyPalette, GIFEncoder, quantize } from "gifenc";

export type ToGifWorker =
  | { kind: "colours"; pixels: Uint8ClampedArray }
  | { kind: "frame"; pixels: Uint8ClampedArray; width: number; height: number; delay: number }
  | { kind: "end" };
export type FromGifWorker = { kind: "ready" } | { kind: "file"; bytes: Uint8Array };

const gif = GIFEncoder();
// One palette for the whole clip: one for each frame would make plain areas flicker.
let palette: number[][] = [];

self.onmessage = ({ data }: MessageEvent<ToGifWorker>) => {
  if (data.kind === "colours") palette = quantize(data.pixels, 256, { format: "rgb565" });
  else if (data.kind === "frame") {
    const { pixels, width, height, delay } = data;
    gif.writeFrame(applyPalette(pixels, palette, "rgb565"), width, height, {
      palette: gif.bytesView().length === 0 ? palette : undefined,
      delay,
    });
  } else {
    gif.finish();
    const bytes = gif.bytes();
    self.postMessage({ kind: "file", bytes } satisfies FromGifWorker, {
      transfer: [bytes.buffer],
    });
    return;
  }
  self.postMessage({ kind: "ready" } satisfies FromGifWorker);
};
