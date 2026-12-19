// Draws any moment of the blocks at any size, for the site's downloads. Never installed. The
// pointer's ripple is left out: a download has no pointer.
import { mixRgb, type Rgb } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame, ink } from "../../system/frame";
import { cubesOf, faceShares, type IsometricCubesLook, risePace } from "./styles";

export const createFrame = elementsFrame<IsometricCubesLook>({
  colors: ({ color, color2 }) => [color, color2].map(tokenColor),
  period: ({ speed }, { ambient }) => ambient * risePace(speed) * 2,
  paint(pen, { time, still, ambient, ease }, { settings: look, palette, width, height }) {
    const { size, groups } = cubesOf(look, width, height);
    const sheet = document.createElement("canvas");
    const base = pen.getTransform();
    sheet.width = Math.max(1, Math.round(width * base.a));
    sheet.height = Math.max(1, Math.round(height * base.d));
    const blocks = sheet.getContext("2d");
    if (!blocks) return;
    blocks.setTransform(base);
    const faces = palette.colors.map((color) => {
      const face = (share: number) => ink(mixRgb(palette.ground, color as Rgb, share / 100));
      return {
        top: faceShares.top.map(face),
        left: face(faceShares.left),
        right: face(faceShares.right),
      };
    });
    const every = ambient * risePace(look.speed);
    const shape = (fill: string | undefined, points: [number, number][]) => {
      blocks.fillStyle = fill ?? "";
      blocks.beginPath();
      for (const [x, y] of points) blocks.lineTo(x * size, y * size);
      blocks.fill();
    };
    for (const { y, ahead, cubes } of groups) {
      // There and back again, eased each way, as the animation alternates.
      const there = time / every + ahead;
      const at = still ? 0 : ease(Math.floor(there) % 2 ? 1 - (there % 1) : there % 1);
      for (const { x, lift, tone, second } of cubes) {
        const ink = faces[second ? 1 : 0];
        blocks.save();
        blocks.translate(x, y - lift - at * look.rise * size * 0.5);
        if (look.style === "tiles") {
          blocks.translate(size * 0.035, size * 0.5774 * 0.035);
          blocks.scale(0.93, 0.93);
        } else {
          shape(ink?.left, [
            [0, 0.2887],
            [0.5, 0.5774],
            [0.5, 2],
            [0, 1.7114],
          ]);
          shape(ink?.right, [
            [1, 0.2887],
            [0.5, 0.5774],
            [0.5, 2],
            [1, 1.7114],
          ]);
        }
        shape(ink?.top[tone], [
          [0.5, 0],
          [1, 0.2887],
          [0.5, 0.5774],
          [0, 0.2887],
        ]);
        blocks.restore();
      }
    }
    // Drawn solid first, then laid down at their strength, so nothing behind a block shows through.
    pen.globalAlpha = look.strength;
    pen.drawImage(sheet, 0, 0, width, height);
  },
});
