import type { FrameSize } from "./options";
import { type Capture, drawClip } from "./render";

/** Whether this browser can write H.264, the only video every app opens. */
export async function canMakeMp4(): Promise<boolean> {
  if (typeof VideoEncoder === "undefined") return false;
  try {
    const { supported } = await VideoEncoder.isConfigSupported({
      codec: "avc1.640028",
      width: 1920,
      height: 1080,
      bitrate: 10_000_000,
      framerate: 30,
    });
    return supported === true;
  } catch {
    return false;
  }
}

/** An H.264 clip, with every frame at its own time. */
export async function makeMp4(
  capture: Capture,
  size: FrameSize,
  clip: { seconds: number; fps: number },
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output } = await import("mediabunny");
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  let source: InstanceType<typeof CanvasSource> | undefined;
  try {
    await drawClip(
      capture,
      size,
      clip,
      async (canvas, index, frames) => {
        if (!source) {
          source = new CanvasSource(canvas, {
            codec: "avc",
            bitrate: Math.max(2_000_000, Math.round(size.width * size.height * clip.fps * 0.16)),
            keyFrameInterval: 1,
          });
          output.addVideoTrack(source, { frameRate: clip.fps });
          await output.start();
        }
        await source.add(index / clip.fps, 1 / clip.fps);
        onProgress((index + 1) / frames);
      },
      signal,
    );
    await output.finalize();
  } catch (error) {
    if (output.state !== "finalized") await output.cancel().catch(() => {});
    throw error;
  }
  if (!target.buffer) throw new Error("The clip is empty.");
  return new Blob([target.buffer], { type: "video/mp4" });
}
