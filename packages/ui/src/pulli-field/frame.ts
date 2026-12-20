// Draws any moment of the field at any size, for the site's downloads. Never installed.
import {
  type BackgroundPainter,
  type BackgroundScene,
  type CreatePainter,
  mixRgb,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame, type FramePainter, ink, phase } from "../../system/frame";
import { createLens } from "./pulli-field.engine";
import {
  type PulliFieldLook,
  type PulliFieldProps,
  pulliDotSizes,
  pulliLensWays,
  pulliMoment,
  pulliRing,
  pulliWaveSpeeds,
} from "./styles";

type Look = Required<
  Pick<
    PulliFieldProps,
    "shape" | "columns" | "rows" | "dotSize" | "dotColor" | "crest" | "effect" | "waveSpeed"
  >
> &
  Pick<PulliFieldProps, "glyphs" | "clickRipple"> &
  PulliFieldLook;

/** How far a dot is lit at a share of its cycle: up, down, then rest. */
const lit = (at: number, ease: (share: number) => number) =>
  at < 0.12 ? ease(at / 0.12) : at < 0.24 ? 1 - ease((at - 0.12) / 0.12) : 0;

/** The grid, drawn the way the component's styles do. */
const createGrid = elementsFrame<Look>({
  colors: (look) => [tokenColor(look.dotColor), tokenColor(look.crest)],
  period: (look, { loop }) => loop * 2 * pulliWaveSpeeds[look.waveSpeed],
  paint(pen, moment, { settings: look, palette, width, height, coarse }) {
    const [rest = palette.muted, crest = palette.text] = palette.colors;
    const { shape, columns, rows } = look;
    const wave = pulliWaveSpeeds[look.waveSpeed];
    const every = moment.loop * 2 * wave;
    const [across, down] = [width / columns, height / rows];
    const size = Math.min(pulliDotSizes.max, Math.max(pulliDotSizes.min, look.dotSize));
    const most = (times: number) => Math.min(size * times, across / 1.6, down / 1.6);
    const characters = [...(look.glyphs?.trim() || "+×○")];
    for (let index = 0; index < columns * rows; index++) {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      if (coarse && (column + row) % 2) continue;
      const delay =
        look.effect === "wave"
          ? moment.fast * pulliRing(index, columns, rows) * wave
          : -every * pulliMoment(index);
      let share = moment.still ? 0 : lit(phase(moment.time, every, delay), moment.ease);
      // Pixels switch on and off in steps.
      if (shape === "pixel") share = Math.floor(share * 2) / 2;
      pen.save();
      pen.translate((column + 0.5) * across, (row + 0.5) * down);
      pen.scale(1 + share * 0.6, 1 + share * 0.6);
      pen.fillStyle = ink(mixRgb(rest, crest, share));
      pen.beginPath();
      const box = (w: number, h: number, corner = 0) =>
        pen.roundRect(-w / 2, -h / 2, w, h, Math.min(corner, w / 2, h / 2));
      if (shape === "pulli") box(most(1), most(1), size);
      else if (shape === "line") box(Math.max(1, size / 4), Math.min(size * 3, down / 1.6), size);
      else if (shape === "slat")
        box(Math.min(size * 3, across / 1.6), Math.min(size / 2, down / 1.6));
      else if (shape === "square") box(most(1), most(1));
      else if (shape === "pixel") box(most(2), most(2));
      else if (shape === "glyph") {
        pen.font = `${most(2.5)}px ${moment.mono}`;
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.fillText(characters[index % characters.length] as string, 0, 0);
      } else {
        const half = most(1.5) / 2;
        const form = index % 4;
        if (form === 0) box(half * 2, half * 2, half);
        else if (form === 1) box(half * 2, half * 2);
        else {
          const corners =
            form === 2
              ? [
                  [0, -1],
                  [1, 0],
                  [0, 1],
                  [-1, 0],
                ]
              : [
                  [0, -1],
                  [1, 1],
                  [-1, 1],
                ];
          for (const [x = 0, y = 0] of corners) pen.lineTo(x * half, y * half);
          pen.closePath();
        }
      }
      pen.fill();
      pen.restore();
    }
  },
});

/** The playground's settings as a lens takes them. */
const lensScene = (scene: BackgroundScene<Look>): BackgroundScene<PulliFieldLook> => ({
  ...scene,
  settings: {
    ...scene.settings,
    ...pulliLensWays,
    speed: 1 / pulliWaveSpeeds[scene.settings.waveSpeed],
    clickEffect: scene.settings.clickRipple ?? false,
  },
});

/** A painter that becomes the grid or the lens its settings name when it is first given a scene. */
export const createFrame: CreatePainter<Look> = (canvas) => {
  let grid: FramePainter<Look> | undefined;
  let lens: BackgroundPainter<PulliFieldLook> | undefined;
  const made: FramePainter<Look> = {
    colors: ({ lens: kind, color1, color2, glowColor, dotColor, crest }) =>
      (kind === "none" ? [dotColor, crest] : [color1, color2, glowColor, "foreground"]).map(
        tokenColor,
      ),
    ownQuiet: true,
    prepare(scene) {
      if (scene.settings.lens === "none") grid ??= createGrid(canvas);
      else lens ??= createLens(canvas);
      if (!grid && !lens) throw new Error("This browser can't draw it.");
      lens?.prepare?.(lensScene(scene));
    },
    advance(seconds, scene) {
      grid?.advance(seconds, scene);
      lens?.advance(seconds, lensScene(scene));
    },
    draw(scene) {
      grid?.draw(scene);
      lens?.draw(lensScene(scene));
    },
    period: (settings) => grid?.period?.(settings),
    // The grid is elements, whose moment is read from the page.
    read: (host) => (createGrid(document.createElement("canvas")) as typeof made)?.read?.(host),
    save: () => (grid ?? lens)?.save(),
    restore(moment, scene) {
      grid?.restore(moment, scene);
      lens?.restore(moment, lensScene(scene));
    },
    release: () => lens?.release?.(),
  };
  return made;
};
