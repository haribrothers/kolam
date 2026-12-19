// Draws the light on a 2D canvas. One repeat of the screen's openings is drawn once; the light is
// that repeat, leaned and stretched, and laid over the wall. Its soft edge is drawn into the repeat,
// so each frame lays the light down once.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  pictureOf,
  type Rgb,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { JaliLightLook } from "./styles";

type Pen = CanvasRenderingContext2D;
const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];
/** Seconds the sun takes to lean over and come back. */
const daySeconds = 60;

const polygon = (
  pen: Pen,
  x: number,
  y: number,
  points: number,
  outer: number,
  inner = outer,
  turn = 0,
) => {
  pen.beginPath();
  const corners = inner === outer ? points : points * 2;
  for (let corner = 0; corner < corners; corner++) {
    const angle = turn + (corner / corners) * round;
    const radius = corner % 2 && inner !== outer ? inner : outer;
    pen.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  pen.closePath();
  pen.fill();
};

/** The openings of one repeat, 1 wide, and how tall the repeat is. */
const screens: Record<JaliLightLook["pattern"], { tall: number; carve(pen: Pen): void }> = {
  star: {
    tall: 1,
    carve(pen) {
      // An eight-pointed star in the middle, crosses at the corners and slim slots between.
      polygon(pen, 0.5, 0.5, 8, 0.36, 0.27, round / 16);
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const)
        polygon(pen, x, y, 4, 0.27, 0.12);
      for (const [x, y, turn] of [
        [0.5, 0, 0],
        [0.5, 1, 0],
        [0, 0.5, round / 4],
        [1, 0.5, round / 4],
      ] as const) {
        pen.save();
        pen.translate(x, y);
        pen.rotate(turn);
        polygon(pen, 0, 0, 2, 0.17, 0.055);
        pen.restore();
      }
    },
  },
  hexagon: {
    tall: Math.sqrt(3),
    carve(pen) {
      const high = Math.sqrt(3);
      for (const [x, y] of [
        [0.5, high / 2],
        [0, 0],
        [1, 0],
        [0, high],
        [1, high],
      ] as const) {
        // Each cell is a six-sided opening with a stone star left standing in it, itself pierced.
        polygon(pen, x, y, 6, 0.51, 0.51, round / 12);
        pen.globalCompositeOperation = "destination-out";
        polygon(pen, x, y, 6, 0.42, 0.25, round / 12);
        pen.globalCompositeOperation = "source-over";
        polygon(pen, x, y, 6, 0.3, 0.16, round / 12);
      }
    },
  },
  lattice: {
    tall: 1,
    carve(pen) {
      for (const [x, y] of [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
        [0, 0],
        [0.5, 0],
        [1, 0],
        [0, 0.5],
        [0.5, 0.5],
        [1, 0.5],
        [0, 1],
        [0.5, 1],
        [1, 1],
      ] as const)
        polygon(pen, x, y, 4, 0.195);
    },
  },
};

/** How far the light leans and how long it is, with the sun at a point of its day. */
const fallOf = ({ slant }: JaliLightLook, way: number, sun = 0, breath = 0) => ({
  lean: way * (slant * 0.75 + 0.14 * sun),
  long: 1 + slant * 0.5 + 0.06 * breath,
});

/** Draws the jali light. */
export const createJaliLight = (canvas: HTMLCanvasElement) => {
  let light: CanvasPattern | null = null;
  let scale = 1;
  const prepare = ({ settings: look, palette, ratio, rtl }: BackgroundScene<JaliLightLook>) => {
    const { tall, carve } = screens[look.pattern];
    const { size } = look;
    const sharp = pictureOf(size, size * tall, ratio, (pen) => {
      pen.scale(size, size);
      pen.fillStyle = inkOf(palette.colors[0] ?? black);
      carve(pen);
    });
    // The same light a few times, spread along the way the sun shines, is a soft edge.
    const passes = look.softness > 0 ? 5 : 1;
    const { lean, long } = fallOf(look, rtl ? -1 : 1);
    const picture = pictureOf(size, size * tall, ratio, (pen) => {
      const { width, height } = sharp;
      pen.fillStyle = pen.createPattern(sharp, "repeat") ?? "";
      pen.globalAlpha = (look.strength * 0.85) / passes ** 0.82;
      for (let pass = 0; pass < passes; pass++) {
        const off = (pass - (passes - 1) / 2) * look.softness * 0.035 * width;
        const down = (off * 0.8) / long;
        pen.setTransform(1, 0, 0, 1, off - lean * down, down);
        pen.fillRect(-width, -height, width * 3, height * 3);
      }
    });
    // The repeat is a whole number of canvas pixels, so it joins up; this puts its size right.
    scale = size / picture.width;
    light = canvas.getContext("2d")?.createPattern(picture, "repeat") ?? null;
  };
  return canvasPainter<JaliLightLook>(canvas, {
    start: () => ({ time: 0 }),
    colors: ({ color, shadeColor }) => [color, shadeColor].map(tokenColor),
    period: ({ speed }) => (speed > 0 ? daySeconds / speed : undefined),
    prepare,
    paint(pen, { settings: look, palette, width, height, rtl }, time) {
      const shade = palette.colors[1] ?? black;
      const way = rtl ? -1 : 1;
      const sun = Math.sin((time * look.speed * round) / daySeconds);
      const breath = Math.cos((time * look.speed * round) / daySeconds);
      pen.fillStyle = inkOf(shade, 0.3 * look.strength);
      pen.fillRect(0, 0, width, height);
      const { lean, long } = fallOf(look, way, sun, breath);
      pen.fillStyle = light ?? "";
      pen.save();
      pen.translate(width / 2 + sun * look.size * 0.9 * way, height / 2);
      pen.transform(scale, 0, lean * scale, long * scale, 0, 0);
      const reach = ((width + height) * 1.1) / scale;
      pen.fillRect(-reach, -reach, reach * 2, reach * 2);
      pen.restore();
      // It falls off toward the far corner of the wall.
      pen.globalCompositeOperation = "destination-in";
      const far = Math.hypot(width, height);
      const [x, y] = [width * (0.5 - way * (0.32 - 0.06 * sun)), height * 0.2];
      const fall = pen.createRadialGradient(x, y, 0, x, y, far);
      fall.addColorStop(0, inkOf(black));
      fall.addColorStop(0.4, inkOf(black, 0.85));
      fall.addColorStop(1, inkOf(black, 0.25));
      pen.fillStyle = fall;
      pen.fillRect(0, 0, width, height);
      pen.globalCompositeOperation = "source-over";
    },
  });
};
