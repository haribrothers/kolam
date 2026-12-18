// Draws any moment of the streaks at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink, phase } from "../../system/frame";
import { type StarStreaksProps, streakFlight, streaksOf } from "./styles";

type Look = Required<
  Pick<StarStreaksProps, "count" | "angle" | "length" | "width" | "color" | "tailColor" | "speed">
>;

/** How much of a streak shows at a share of its time. */
const shown = (at: number) =>
  at < 0.06 ? at / 0.06 : at < 0.2 ? 1 : at < 0.3 ? (0.3 - at) / 0.1 : 0;

export const createFrame = elementsFrame<Look>({
  colors: (look) => [tokenColor(look.color), tokenColor(look.tailColor)],
  paint(pen, { time, still, ambient }, { settings: look, palette, width, height, rtl, coarse }) {
    const [head = palette.text, tail = palette.text] = palette.colors;
    if (rtl) {
      pen.translate(width, 0);
      pen.scale(-1, 1);
    }
    const fly = streakFlight * Math.max(width, height);
    const base = pen.getTransform();
    for (const [index, streak] of streaksOf(look.count, look.angle).entries()) {
      if (coarse && index % 2) continue;
      const every = (ambient * streak.every) / look.speed;
      const at = phase(time, every, -every * streak.ahead);
      const opacity = still ? 1 : shown(at);
      if (opacity <= 0) continue;
      const long = Math.round(look.length * streak.long);
      pen.setTransform(base);
      pen.translate(streak.x * width, streak.y * height + look.width / 2);
      pen.rotate((look.angle * Math.PI) / 180);
      pen.translate(fly * (still ? streak.held : Math.min(1, at / 0.3)), 0);
      const light = pen.createLinearGradient(-long, 0, 0, 0);
      light.addColorStop(0, ink(tail, 0));
      light.addColorStop(0.7, ink(tail, 0.45));
      light.addColorStop(1, ink(head));
      pen.globalAlpha = opacity;
      pen.fillStyle = light;
      pen.beginPath();
      pen.roundRect(-long, -look.width / 2, long, look.width, look.width / 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
  },
});
