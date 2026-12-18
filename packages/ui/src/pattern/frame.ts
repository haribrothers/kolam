// Draws the pattern at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink } from "../../system/frame";
import { type PatternProps, patternDot, patternTiles } from "./styles";

type Look = Required<Pick<PatternProps, "kind" | "size" | "thickness" | "fade" | "color">>;

export const createFrame = elementsFrame<Look>({
  colors: (look) => [tokenColor(look.color)],
  // It never moves, so any clip of it loops.
  period: () => 1,
  paint(pen, _moment, { settings: look, palette, width: across, height: down }) {
    const { width, height, lines, dots } = patternTiles[look.kind];
    const shade = ink(palette.colors[0] ?? palette.muted);
    const thick = look.thickness / look.size;
    const line = lines ? new Path2D(lines) : undefined;
    pen.save();
    pen.scale(look.size, look.size);
    pen.strokeStyle = shade;
    pen.fillStyle = shade;
    pen.lineWidth = thick;
    for (let y = 0; y < down / look.size; y += height) {
      for (let x = 0; x < across / look.size; x += width) {
        pen.save();
        pen.translate(x, y);
        if (line) pen.stroke(line);
        for (const [cx, cy] of dots ?? []) {
          pen.beginPath();
          pen.arc(cx, cy, thick * patternDot, 0, Math.PI * 2);
          pen.fill();
        }
        pen.restore();
      }
    }
    pen.restore();
    if (look.fade === "edges") {
      // The same ellipse as the component's mask: full to 35%, gone at the nearest side.
      pen.globalCompositeOperation = "destination-in";
      pen.translate(across / 2, down / 2);
      pen.scale(across / 2, down / 2);
      const fade = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      fade.addColorStop(0.35, ink([0, 0, 0]));
      fade.addColorStop(1, ink([0, 0, 0], 0));
      pen.fillStyle = fade;
      pen.fillRect(-1, -1, 2, 2);
      pen.globalCompositeOperation = "source-over";
    }
  },
});
