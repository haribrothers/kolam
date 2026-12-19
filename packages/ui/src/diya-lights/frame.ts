// Draws any moment of the lamps at any size, for the site's downloads. Never installed.
import { mixRgb, type Rgb } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame, ink } from "../../system/frame";
import { type DiyaLightsLook, flameSway, lampsOf } from "./styles";

const white: Rgb = [255, 255, 255];
const black: Rgb = [0, 0, 0];

export const createFrame = elementsFrame<DiyaLightsLook>({
  colors: ({ color, color2, lampColor }) => [color, color2, lampColor].map(tokenColor),
  paint(pen, { time, still, ambient, ease }, { settings: look, palette, width, height }) {
    const [flame = palette.text, edge = palette.text, clay = palette.text] = palette.colors;
    const { lean, low, dim } = flameSway(look.sway);
    const base = pen.getTransform();
    for (const lamp of lampsOf(look)) {
      // There and back again, eased each way, as the animation alternates.
      const there = (time / ambient + lamp.ahead) / lamp.every;
      const at = still ? 0 : ease(Math.floor(there) % 2 ? 1 - (there % 1) : there % 1);
      const size = Math.round(lamp.size);
      pen.setTransform(base);
      pen.translate(lamp.x * width - size / 2, lamp.y * height - size);
      const shade = (stops: [number, string][], light: CanvasGradient) => {
        for (const [stop, color] of stops) light.addColorStop(stop, color);
        return light;
      };
      const oval = (x: number, y: number, rx: number, ry: number, fill: CanvasGradient) => {
        pen.fillStyle = fill;
        pen.beginPath();
        pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        pen.fill();
      };
      const half = (size * (1.5 + 3 * look.glow)) / 2;
      const middle = size * 0.88 - half + half * 2 * 0.38;
      pen.globalAlpha = look.strength * (still ? 1 : 1 - (1 - dim) * at);
      oval(
        size / 2,
        middle,
        half,
        half,
        shade(
          [
            [0, ink(flame, 0.55)],
            [0.45, ink(edge, 0.22)],
            [1, ink(edge, 0)],
          ],
          pen.createRadialGradient(size / 2, middle, 0, size / 2, middle, half),
        ),
      );
      pen.globalAlpha = look.strength;
      const bowl = size * 0.36;
      pen.fillStyle = shade(
        [
          [0, ink(mixRgb(clay, white, 0.18))],
          [1, ink(mixRgb(clay, black, 0.32))],
        ],
        pen.createLinearGradient(0, size - bowl, 0, size),
      );
      pen.beginPath();
      pen.moveTo(size * 0.04, size - bowl);
      pen.lineTo(size * 0.96, size - bowl);
      pen.ellipse(size / 2, size - bowl * 0.9, size * 0.46, bowl * 0.9, 0, 0, Math.PI);
      pen.fill();
      pen.fillStyle = ink(flame);
      for (const [x, y] of [
        [0.26, 0.52],
        [0.5, 0.66],
        [0.74, 0.52],
      ] as const) {
        pen.beginPath();
        pen.arc(size * (0.04 + 0.92 * x), size - bowl * (1 - y), size * 0.028, 0, Math.PI * 2);
        pen.fill();
      }
      const rim = size * 0.64;
      oval(
        size / 2,
        rim,
        size * 0.46,
        size * 0.06,
        shade(
          [
            [0, ink(flame)],
            [0.92, ink(mixRgb(clay, black, 0.25))],
          ],
          pen.createRadialGradient(size / 2, rim, 0, size / 2, rim, size * 0.46),
        ),
      );
      // The flame turns about its foot; each drop is a square stood on its corner.
      pen.translate(size / 2, size * 0.66);
      if (!still) {
        pen.rotate((lean * (2 * at - 1) * Math.PI) / 180);
        pen.scale(1, 1 - (1 - low) * at);
      }
      for (const [wide, fill] of [
        [size * 0.34, edge],
        [size * 0.17, mixRgb(white, flame, 0.45)],
      ] as const) {
        pen.save();
        pen.translate(0, -size * 0.62 * 0.08 - wide / 2);
        pen.scale(1, 1.45);
        pen.rotate(Math.PI / 4);
        if (fill === edge) {
          const light = pen.createLinearGradient(-wide / 2, -wide / 2, wide / 2, wide / 2);
          light.addColorStop(0, ink(edge));
          light.addColorStop(0.55, ink(flame));
          pen.fillStyle = light;
        } else pen.fillStyle = ink(fill);
        pen.beginPath();
        pen.roundRect(-wide / 2, -wide / 2, wide, wide, [0, wide / 2, wide / 2, wide / 2]);
        pen.fill();
        pen.restore();
      }
    }
  },
});
