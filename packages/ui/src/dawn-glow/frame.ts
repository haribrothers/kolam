// Draws any moment of the sky at any size, for the site's downloads. Never installed.
import type { Rgb } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame, ink, phase } from "../../system/frame";
import { type DawnGlowProps, glowColors, glowFade, glowGap, glowStrength } from "./styles";

type Look = Required<Pick<DawnGlowProps, "origin" | "angle" | "bands" | "intensity" | "speed">>;

const black: Rgb = [0, 0, 0];

export const createFrame = elementsFrame<Look>({
  colors: () => glowColors.map(tokenColor),
  period: (look, { ambient }) => ambient / look.speed,
  paint(pen, { time, still, ambient }, { settings: look, palette, width, height }) {
    const at = phase(time, ambient / look.speed);
    const turn = (look.angle * Math.PI) / 180;
    const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
    const long = 3 * width * dx + Math.abs(height * dy);
    /** A repeating gradient over a box three widths wide, as the component's styles draw it. */
    const bands = (left: number, every: number, stops: readonly (readonly [number, string])[]) => {
      const start = [left + 1.5 * width - (dx * long) / 2, height / 2 - (dy * long) / 2] as const;
      const times = Math.ceil(long / every);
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
        still ? -width : -width - at * width,
        width * dx,
        shades.map((color, index) => [index / (shades.length - 1), ink(color)] as const),
      ),
    );
    pen.globalCompositeOperation = "destination-in";
    fill(
      bands(still ? -width : (at - 2) * width, (width * dx) / look.bands, [
        [0, ink(black, glowGap)],
        [0.5, ink(black)],
        [1, ink(black, glowGap)],
      ]),
    );
    const fade =
      look.origin === "top"
        ? pen.createLinearGradient(0, 0, 0, height)
        : pen.createLinearGradient(0, height, 0, 0);
    for (const [stop, share] of glowFade) {
      fade.addColorStop(stop, ink(black, share * glowStrength[look.intensity]));
    }
    fill(fade);
    pen.globalCompositeOperation = "source-over";
  },
});
