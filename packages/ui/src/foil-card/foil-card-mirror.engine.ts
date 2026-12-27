// What the mirror finish reflects: an image, a muted video, or a room drawn here. It is drawn small
// and stretched over the card, so it is as soft as metal shows things, and in rows that are pushed
// aside a little differently each, so it bends as the card turns.
import type { FoilLight } from "./styles";

const [wide, high] = [108, 152] as const;
/** The reflection is larger than the card, so it has room to move against the tilt. */
const roomy = 1.5;

/** A quiet room at dusk: a tall window with its bars, a lamp, a doorway and the floor. */
const drawRoom = (canvas: HTMLCanvasElement): HTMLCanvasElement => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [wide * roomy, high * roomy];
  const pen = sheet.getContext("2d");
  if (!pen) return sheet;
  const tone = (share: number) => {
    canvas.style.color = `color-mix(in oklab, var(--media-foreground) ${share}%, var(--media-ground))`;
    return getComputedStyle(canvas).color;
  };
  const box = (share: number, x: number, y: number, w: number, h: number) => {
    pen.fillStyle = tone(share);
    pen.fillRect(x * sheet.width, y * sheet.height, w * sheet.width, h * sheet.height);
  };
  const wall = pen.createLinearGradient(0, 0, 0, sheet.height);
  for (const [at, share] of [
    [0, 62],
    [0.5, 50],
    [0.72, 40],
    [0.73, 22],
    [1, 38],
  ] as const)
    wall.addColorStop(at, tone(share));
  pen.fillStyle = wall;
  pen.fillRect(0, 0, sheet.width, sheet.height);
  // The window, its bars, and the light it throws on the floor.
  box(100, 0.14, 0.1, 0.3, 0.46);
  box(44, 0.28, 0.1, 0.016, 0.46);
  box(44, 0.14, 0.32, 0.3, 0.014);
  box(72, 0.1, 0.8, 0.36, 0.08);
  // The doorway, darker inside, with a strip of light at its side.
  box(14, 0.66, 0.24, 0.2, 0.49);
  box(88, 0.655, 0.24, 0.02, 0.49);
  // The lamp.
  const glow = pen.createRadialGradient(
    0.55 * sheet.width,
    0.34 * sheet.height,
    1,
    0.55 * sheet.width,
    0.34 * sheet.height,
    0.12 * sheet.width,
  );
  glow.addColorStop(0, tone(100));
  glow.addColorStop(1, "transparent");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, sheet.width, sheet.height);
  canvas.style.color = "";
  return sheet;
};

const loadPicture = (address: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = fail;
    image.src = address;
  });

/** A muted video that plays over again, held on its first frame until it may play. */
const loadVideo = (address: string) =>
  new Promise<HTMLVideoElement>((done, fail) => {
    const video = document.createElement("video");
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto" });
    video.onloadeddata = () => done(video);
    video.onerror = fail;
    video.src = address;
    video.load();
  });

export const createMirror = async (
  canvas: HTMLCanvasElement,
  reflection: string | { video: string } | undefined,
  plays: boolean,
  redraw: () => void,
) => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  [canvas.width, canvas.height] = [wide, high];
  const film = typeof reflection === "object" ? await loadVideo(reflection.video) : undefined;
  const source =
    film ??
    (typeof reflection === "string"
      ? await loadPicture(reflection).catch(() => undefined)
      : undefined) ??
    drawRoom(canvas);
  if (film && plays) film.play().then(redraw, () => {});
  const [w, h] =
    source instanceof HTMLVideoElement
      ? [source.videoWidth, source.videoHeight]
      : source instanceof HTMLImageElement
        ? [source.naturalWidth, source.naturalHeight]
        : [source.width, source.height];
  // It covers the card with room to spare, whatever its own shape.
  const fill = Math.max((wide * roomy) / (w || 1), (high * roomy) / (h || 1));
  const [across, down] = [w * fill, h * fill];
  pen.imageSmoothingQuality = "high";
  return {
    /** Draws the reflection for how the card is held. True while a video plays. */
    draw({ x, y, lx, ly }: FoilLight) {
      // Metal shows the room the other way round, and it moves against the tilt.
      const [aside, up] = [
        (across - wide) * (0.5 + x * 0.34 + (lx - 0.5) * 0.12),
        (down - high) * (0.5 + y * 0.34 + (ly - 0.5) * 0.12),
      ];
      pen.clearRect(0, 0, wide, high);
      const row = 2;
      for (let at = 0; at < high; at += row) {
        const bend = Math.sin(at * 0.055 + x * 2.2) * 4 + Math.sin(at * 0.021 - y * 3) * 7;
        pen.drawImage(
          source,
          (aside + bend + 11) / fill,
          (up + at) / fill,
          Math.max(1, (wide - 2) / fill),
          row / fill,
          0,
          at,
          wide,
          row + 0.5,
        );
      }
      return Boolean(film && !film.paused);
    },
    stop() {
      film?.pause();
      film?.removeAttribute("src");
    },
  };
};
