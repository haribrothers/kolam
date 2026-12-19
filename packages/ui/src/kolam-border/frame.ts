// Draws any moment of the border at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink } from "../../system/frame";
import { borderDrawing, type KolamBorderLook } from "./styles";

/** The trace takes this many times --duration-loop, as the tokens have it. */
const trace = 0.75;

export const createFrame = elementsFrame<KolamBorderLook>({
  colors: ({ color, dotColor }) => [color, dotColor].map(tokenColor),
  paint(pen, { time, still, loop, ease }, { settings: look, palette, width, height, rtl }) {
    const [line = palette.text, dot = palette.text] = palette.colors;
    const { lines, dots } = borderDrawing(look, width);
    const done = still ? 1 : ease(Math.min(1, time / (loop * trace)));
    const base = pen.getTransform();
    for (const side of look.side === "both" ? (["top", "bottom"] as const) : [look.side]) {
      pen.setTransform(base);
      if (rtl) {
        pen.translate(width, 0);
        pen.scale(-1, 1);
      }
      if (side === "top") {
        pen.translate(0, look.depth);
        pen.scale(1, -1);
      } else pen.translate(0, height - look.depth);
      // The line grows along the edge, so a window that widens shows the same.
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, width * done, look.depth);
      pen.clip();
      pen.lineWidth = look.lineWidth;
      pen.lineCap = "round";
      pen.lineJoin = "round";
      pen.fillStyle = ink(dot, look.strength);
      for (const [x, y, r] of dots) {
        pen.beginPath();
        pen.arc(x, y, r, 0, Math.PI * 2);
        pen.fill();
      }
      pen.strokeStyle = ink(line, look.strength);
      for (const d of lines) pen.stroke(new Path2D(d));
      pen.restore();
    }
  },
});
