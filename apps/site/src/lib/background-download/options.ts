/** What a background can be downloaded as, and the limits of each file. No encoder code here. */

export type DownloadFormat = "jpg" | "png" | "mp4" | "gif";

export interface FrameSize {
  width: number;
  height: number;
}

interface FormatRules {
  label: string;
  type: string;
  /** Frames a second, for a clip. */
  fps?: number;
  /** The most seconds a clip takes. */
  seconds?: number;
  /** The most px on the longer and the shorter side. */
  longest: number;
  shortest: number;
  /** The encoder only takes even sizes. */
  even?: boolean;
}

export const formats: Readonly<Record<DownloadFormat, FormatRules>> = {
  jpg: { label: "JPG", type: "image/jpeg", longest: 3840, shortest: 2160 },
  png: { label: "PNG", type: "image/png", longest: 3840, shortest: 2160 },
  mp4: {
    label: "MP4",
    type: "video/mp4",
    fps: 30,
    seconds: 10,
    longest: 1920,
    shortest: 1920,
    even: true,
  },
  gif: { label: "GIF", type: "image/gif", fps: 15, seconds: 6, longest: 1280, shortest: 1280 },
};

export const sizes = ["1920x1080", "2560x1440", "1080x1080", "1080x1920"] as const;
export const lengths = [3, 6, 10] as const;
export const smallestSide = 16;

export const sizeLabel = ({ width, height }: FrameSize): string => `${width} × ${height}`;

export const parseSize = (size: string): FrameSize => {
  const [width = 1920, height = 1080] = size.split("x").map(Number);
  return { width, height };
};

/** The size a file gets: the one asked for, scaled down with its shape kept to the format's limit. */
export function fitSize(format: DownloadFormat, { width, height }: FrameSize): FrameSize {
  const { longest, shortest, even } = formats[format];
  const scale = Math.min(1, longest / Math.max(width, height), shortest / Math.min(width, height));
  const side = (value: number) => {
    const px = Math.max(smallestSide, Math.round(value * scale));
    return even ? px - (px % 2) : px;
  };
  return { width: side(width), height: side(height) };
}

/** The lengths a clip of this format may take, in seconds. */
export const lengthsOf = (format: DownloadFormat): number[] =>
  lengths.filter((length) => length <= (formats[format].seconds ?? 0));

export const fileName = (item: string, format: DownloadFormat, size: FrameSize): string =>
  `${item}-${size.width}x${size.height}.${format}`;

export interface DownloadRequest {
  format: DownloadFormat;
  /** The file's own size, already fitted to its format. */
  size: FrameSize;
  /** A clip's length. */
  seconds: number;
}

export interface LoopPlan {
  /** Frames in the clip. */
  frames: number;
  /** Seconds the background moves on by from frame to frame. */
  step: number;
  /** Frames blended at the end so the clip meets its start; none for whole cycles. */
  blend: number;
}

/**
 * How a clip loops without a jump. A background that repeats gets a whole number of cycles, with
 * its time stretched a little to fit. Any other, or one whose cycle is too long or too short for
 * the clip, has the half second before the clip's first frame mixed into its last frames.
 */
export function loopPlan(seconds: number, fps: number, period: number | undefined): LoopPlan {
  const frames = Math.round(seconds * fps);
  if (period) {
    const cycles = Math.floor(seconds / period + 0.25);
    const stretch = (cycles * period) / seconds;
    if (cycles > 0 && stretch >= 0.75) return { frames, step: stretch / fps, blend: 0 };
  }
  return { frames, step: 1 / fps, blend: Math.round(fps / 2) };
}
