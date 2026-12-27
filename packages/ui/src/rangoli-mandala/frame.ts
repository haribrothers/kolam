// Draws any moment of the rings at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink } from "../../system/frame";
import { mandalaInk, mandalaRings, type RangoliMandalaLook } from "./styles";

export const createFrame = elementsFrame<RangoliMandalaLook>({
  colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
  period: ({ speed }, { ambient }) => ambient / speed,
  paint(pen, { time, still, ambient }, { settings: look, palette, width, height }) {
    const solid = mandalaInk(look.finish);
    pen.translate(width / 2, height / 2);
    const scale = (Math.min(width, height) * look.size) / 200;
    pen.scale(scale, scale);
    pen.lineWidth = solid.line;
    const base = pen.getTransform();
    for (const ring of mandalaRings(look)) {
      pen.setTransform(base);
      if (!still) pen.rotate((((ring.turn * Math.PI) / 180) * time * look.speed) / ambient);
      const [petals, hearts, dots] = ring.colors.map(
        (pick) => palette.colors[pick] ?? palette.text,
      );
      for (const [path, color, share, lined] of [
        [ring.petals, petals, solid.petals, true],
        [ring.hearts, hearts, solid.hearts, true],
        [ring.dots, dots, solid.dots, false],
      ] as const) {
        const shape = new Path2D(path);
        pen.fillStyle = ink(color ?? palette.text, share * look.strength);
        pen.fill(shape);
        pen.strokeStyle = ink(color ?? palette.text, look.strength);
        if (lined) pen.stroke(shape);
      }
    }
  },
});
