import { type DownloadRequest, formats } from "./options";
import { type Capture, drawStill } from "./render";

/** Makes the file in the browser. Nothing is sent anywhere. */
export async function makeFile(
  capture: Capture,
  { format, size, seconds }: DownloadRequest,
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const { fps, type } = formats[format];
  if (!fps) return drawStill(capture, size, type);
  if (format === "mp4") {
    const { makeMp4 } = await import("./mp4");
    return makeMp4(capture, size, { seconds, fps }, onProgress, signal);
  }
  const { makeGif } = await import("./gif");
  return makeGif(capture, size, { seconds, fps }, onProgress, signal);
}
