// Draws any moment of the sky at any size, for the site's downloads. Never installed.
import {
  type BackgroundPainter,
  type CreatePainter,
  type Rgb,
  scatter,
} from "../../lib/background/background";
import { elementsFrame, type FramePainter, ink, phase } from "../../system/frame";
import { createCurtain } from "./dawn-glow-curtain.engine";
import { createWave } from "./dawn-glow-wave.engine";
import {
  type DawnGlowLook,
  dawnGlowColors,
  glowFade,
  glowGap,
  glowStart,
  glowStrength,
} from "./styles";

const black: Rgb = [0, 0, 0];

/** The slanted bands, drawn the way the component's styles do. */
const createBands = elementsFrame<DawnGlowLook>({
  colors: dawnGlowColors,
  period: (look, { ambient }) => (look.speed > 0 ? ambient / look.speed : undefined),
  paint(pen, { time, still, ambient }, { settings: look, palette, width, height }) {
    const at = phase(time, ambient / Math.max(look.speed, 1e-4));
    const { scale } = look;
    const begin = glowStart(look.seed);
    const [each, gap] = [1 / look.bands, glowGap(look.glow)];
    const turn = (look.angle * Math.PI) / 180;
    const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
    const wide = width * (2 + scale);
    const long = wide * dx + Math.abs(height * dy);
    /** A repeating gradient over a box as wide as the component's, as the component's styles draw it. */
    const bands = (left: number, every: number, stops: readonly (readonly [number, string])[]) => {
      // It begins up to one round early, where its seed says.
      const early = every * begin;
      const start = [
        left + wide / 2 - dx * (long / 2 + early),
        height / 2 - dy * (long / 2 + early),
      ] as const;
      const times = Math.ceil((long + early) / every);
      const reach = times * every;
      const light = pen.createLinearGradient(
        start[0],
        start[1],
        start[0] + dx * reach,
        start[1] + dy * reach,
      );
      for (let round = 0; round < times; round++) {
        for (const [stop, shade] of stops) {
          light.addColorStop(Math.min(1, (round + stop) / times), shade);
        }
      }
      return light;
    };
    const fill = (light: CanvasGradient | string) => {
      pen.fillStyle = light;
      pen.fillRect(0, 0, width, height);
    };
    const shades = [...palette.colors, palette.colors[0] ?? palette.text];
    fill(
      bands(
        still ? -width : -width - at * width * scale,
        width * scale * dx,
        shades.map((color, index) => [index / (shades.length - 1), ink(color)] as const),
      ),
    );
    pen.globalCompositeOperation = "destination-in";
    fill(
      bands(still ? -width : -width + (at - 1) * width * scale, width * scale * dx * each, [
        [0, ink(black, gap)],
        [0.5, ink(black)],
        [1, ink(black, gap)],
      ]),
    );
    const fade =
      look.origin === "top"
        ? pen.createLinearGradient(0, 0, 0, height)
        : pen.createLinearGradient(0, height, 0, 0);
    for (const [stop, share] of glowFade) {
      fade.addColorStop(stop, ink(black, share * glowStrength[look.intensity] * look.opacity));
    }
    fill(fade);
    if (look.edgeFade > 0) {
      const edge = look.edgeFade / 2;
      for (const end of [
        [width, 0],
        [0, height],
      ] as const) {
        const rim = pen.createLinearGradient(0, 0, end[0], end[1]);
        for (const [stop, share] of [
          [0, 0],
          [edge, 1],
          [1 - edge, 1],
          [1, 0],
        ] as const)
          rim.addColorStop(stop, ink(black, share));
        fill(rim);
      }
    }
    pen.globalCompositeOperation = "source-over";
    if (look.brightness === 1 && look.grain === 0) return;
    const { canvas } = pen;
    const image = pen.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const shade = look.brightness * (1 + (scatter(i / 4) - 0.5) * look.grain * 0.5);
      for (const c of [i, i + 1, i + 2]) data[c] = (data[c] as number) * shade;
    }
    pen.putImageData(image, 0, 0);
  },
});

/** A painter that becomes the shape its settings name when it is first given a scene. */
export const createFrame: CreatePainter<DawnGlowLook> = (canvas) => {
  let painter: FramePainter<DawnGlowLook> | undefined;
  const made: FramePainter<DawnGlowLook> = {
    colors: dawnGlowColors,
    ownQuiet: true,
    prepare(scene) {
      const { shape } = scene.settings;
      const create = { curtain: createCurtain, wave: createWave, bands: createBands }[shape];
      painter ??= create(canvas) as BackgroundPainter<DawnGlowLook> | undefined;
      if (!painter) throw new Error("This browser can't draw it.");
      painter.prepare?.(scene);
    },
    advance: (seconds, scene) => painter?.advance(seconds, scene),
    draw: (scene) => painter?.draw(scene),
    period: (settings) => painter?.period?.(settings),
    // The bands are elements, whose moment is read from the page.
    read: (host) => (createBands(document.createElement("canvas")) as typeof painter)?.read?.(host),
    save: () => painter?.save(),
    restore: (moment, scene) => painter?.restore(moment, scene),
    release: () => painter?.release?.(),
  };
  return made;
};
