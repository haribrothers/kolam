import type { frames } from "@internal/ui/frames";
import {
  type BackgroundPalette,
  type BackgroundScene,
  backgroundMoment,
  isCoarse,
  readPalette,
} from "@internal/ui/lib/background";
import type { ControlValues } from "../live-playground/controls";
import { type FrameSize, loopPlan } from "./options";

type CreateFrame = Awaited<ReturnType<(typeof frames)[string]>>;
type Settings = Record<string, unknown>;

/** A background as the stage showed it at one moment: all a file is drawn from. */
export interface Capture {
  name: string;
  create: CreateFrame;
  settings: ControlValues;
  /** Missing where this browser can't draw the background, such as a shader without WebGL2. */
  palette?: BackgroundPalette;
  moment: unknown;
  /** It stood still: reduced motion, or a background that never moves. */
  still: boolean;
  rtl: boolean;
  /** The box it filled on the stage, in CSS pixels. */
  stage: FrameSize;
}

/** Reads the background in `host` at this moment. */
export function captureBackground(
  name: string,
  host: HTMLElement,
  create: CreateFrame,
  settings: ControlValues,
): Capture {
  const painter = create(document.createElement("canvas"));
  const layer = host.querySelector(":scope > [aria-hidden]") ?? host;
  const colors = painter?.colors(settings as never);
  const capture: Capture = {
    name,
    create,
    settings,
    palette: colors && readPalette(host, layer, colors),
    moment: backgroundMoment(host) ?? painter?.read?.(host),
    still: host.hasAttribute("data-still"),
    rtl: getComputedStyle(host).direction === "rtl",
    stage: { width: Math.max(1, host.clientWidth), height: Math.max(1, host.clientHeight) },
  };
  painter?.release?.();
  return capture;
}

/** One background being drawn at one size, with nothing on top of it. */
function openFrame(capture: Capture, size: FrameSize, still: boolean) {
  const surface = document.createElement("canvas");
  surface.width = size.width;
  surface.height = size.height;
  const painter = capture.create(surface);
  const { palette, stage } = capture;
  if (!painter || !palette) throw new Error("This browser can't draw the background.");
  // The picture keeps the stage's scale: what was there fills the new shape, no more than before.
  const ratio = Math.min(size.width / stage.width, size.height / stage.height);
  const scene: BackgroundScene<Settings> = {
    settings: capture.settings,
    palette,
    width: size.width / ratio,
    height: size.height / ratio,
    ratio,
    rtl: capture.rtl,
    still,
    coarse: isCoarse(),
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    quiet: {
      props: { quietZone: "off", quietPadding: 0, quietFeather: 0, quietShape: "ellipse" },
      rects: [],
    },
  };
  const drawn = scene as never;
  painter.prepare?.(drawn);
  if (capture.moment !== undefined) painter.restore(capture.moment, drawn);
  const [r, g, b] = palette.ground;
  return {
    painter,
    advance: (seconds: number) => painter.advance(seconds, drawn),
    /** Draws the moment it is at over the page's own colour. */
    drawOn(pen: CanvasRenderingContext2D) {
      painter.draw(drawn);
      pen.fillStyle = `rgb(${r} ${g} ${b})`;
      pen.fillRect(0, 0, size.width, size.height);
      pen.drawImage(surface, 0, 0);
    },
    close: () => painter.release?.(),
  };
}

function sheet({ width, height }: FrameSize) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: false });
  if (!pen) throw new Error("No 2D canvas here.");
  return { canvas, pen };
}

/** A picture of the moment captured. */
export async function drawStill(capture: Capture, size: FrameSize, type: string): Promise<Blob> {
  const frame = openFrame(capture, size, capture.still);
  try {
    const { canvas, pen } = sheet(size);
    frame.drawOn(pen);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.92));
    if (!blob) throw new Error("The picture is too large for this browser.");
    return blob;
  } finally {
    frame.close();
  }
}

/** Lets the page answer input between two frames. A hidden tab doesn't slow it, as a timer would. */
const breathe = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(null);
  });

/**
 * Draws a clip's frames in turn on one canvas and hands each to `take`. Every frame is drawn for
 * its own moment, however long it takes, and the last one leads into the first.
 */
export async function drawClip(
  capture: Capture,
  size: FrameSize,
  { seconds, fps }: { seconds: number; fps: number },
  take: (canvas: HTMLCanvasElement, index: number, frames: number) => void | Promise<void>,
  signal: AbortSignal,
): Promise<void> {
  const frame = openFrame(capture, size, false);
  try {
    const { canvas, pen } = sheet(size);
    const period = frame.painter.period?.(capture.settings as never);
    const plan = loopPlan(seconds, fps, period);
    // Two cycles on, every wave that starts late is under way and the cycle repeats exactly.
    if (period && plan.blend === 0) frame.advance(period * 2);
    const lead: HTMLCanvasElement[] = [];
    const total = plan.frames + plan.blend;
    for (let index = 0; index < total; index++) {
      signal.throwIfAborted();
      frame.drawOn(pen);
      const place = index - plan.blend;
      if (place < 0) {
        const kept = sheet(size);
        kept.pen.drawImage(canvas, 0, 0);
        lead.push(kept.canvas);
      } else {
        // The end fades into the half second before the first frame, so the next one follows on.
        const end = place - (plan.frames - plan.blend);
        const before = lead[end];
        if (end >= 0 && before) {
          pen.globalAlpha = (end + 1) / (plan.blend + 1);
          pen.drawImage(before, 0, 0);
          pen.globalAlpha = 1;
        }
        await take(canvas, place, plan.frames);
      }
      frame.advance(plan.step);
      await breathe();
    }
  } finally {
    frame.close();
  }
}
