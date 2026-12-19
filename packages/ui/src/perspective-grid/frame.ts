// Draws any moment of the floor at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink, phase } from "../../system/frame";
import { floorPace, type PerspectiveGridLook } from "./styles";

export const createFrame = elementsFrame<PerspectiveGridLook, { perspective: number }>({
  colors: ({ color, glowColor }) => [color, glowColor].map(tokenColor),
  read: (host) => ({
    perspective: Number.parseFloat(getComputedStyle(host).getPropertyValue("--perspective")),
  }),
  period: (look, { ambient }) => (look.scan ? undefined : ambient * floorPace(look)),
  paint(pen, { time, still, ambient, own }, { settings: look, palette, width, height, ratio }) {
    const eye = own?.perspective || 1000;
    const [line = palette.text, glow = palette.text] = palette.colors;
    const horizon = (look.sides === "both" ? 0.5 : look.horizon / 100) * height;
    const base = pen.getTransform();
    if (look.glow > 0) {
      // The light is an oval as wide as the box, round the horizon.
      pen.save();
      pen.translate(width / 2, horizon);
      pen.scale(width * 0.62, height * 0.22);
      const light = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, ink(glow, 0.7));
      light.addColorStop(1, ink(glow, 0));
      pen.globalAlpha = look.strength * look.glow;
      pen.fillStyle = light;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();
    }
    const deep = height - horizon;
    const sheet = document.createElement("canvas");
    sheet.width = Math.max(1, Math.round(width * ratio));
    sheet.height = Math.max(1, Math.round(deep * ratio));
    const floor = sheet.getContext("2d");
    if (!floor || deep <= 0) return;
    floor.scale(sheet.width / width, sheet.height / deep);
    const long = eye * 5;
    /** How large things are at a distance, against their size at the front. */
    const at = (far: number) => eye / (eye + far);
    const strip = (from: number, to: number) => {
      const [near, end] = [deep * at(Math.max(from, -eye * 0.5)), deep * at(to)];
      floor.fillRect(0, end, width, near - end);
    };
    // It comes one cell closer, then starts again.
    const moved = still ? 0 : 1 - phase(time, ambient * floorPace(look));
    floor.fillStyle = ink(line);
    for (let far = (moved - 1) * look.size; far < long; far += look.size)
      strip(Math.max(0, far), Math.max(0, far + look.lineWidth * 1.75));
    const half = look.lineWidth / 2;
    const reach = Math.ceil((width * 3) / look.size);
    for (let rail = -reach; rail <= reach; rail++) {
      const x = rail * look.size;
      floor.beginPath();
      floor.moveTo(width / 2 + x - half, deep);
      floor.lineTo(width / 2 + x + half, deep);
      floor.lineTo(width / 2 + (x + half) * at(long), deep * at(long));
      floor.lineTo(width / 2 + (x - half) * at(long), deep * at(long));
      floor.fill();
    }
    if (look.scan && !still) {
      const run = Math.min(1, phase(time, ambient / 2) / 0.75);
      const band = eye * 0.7;
      const from = eye * 4.3 - run * (eye * 4.3 + band);
      const slices = 40;
      for (let slice = 0; slice < slices; slice++) {
        const share = slice / slices;
        const strong = share < 0.35 ? share / 0.35 : (1 - share) / 0.65;
        const far = from + band * share;
        if (far + band / slices < 0) continue;
        floor.fillStyle = ink(glow, 0.6 * strong * Math.min(1, run / 0.2));
        strip(Math.max(0, far), far + band / slices);
      }
    }
    // It fades out before the horizon.
    floor.globalCompositeOperation = "destination-in";
    const fade = floor.createLinearGradient(0, deep * 0.17, 0, deep * 0.6);
    fade.addColorStop(0, ink(line, 0));
    fade.addColorStop(1, ink(line));
    floor.fillStyle = fade;
    floor.fillRect(0, 0, width, deep);
    pen.globalAlpha = look.strength;
    pen.drawImage(sheet, 0, horizon, width, deep);
    if (look.sides === "both") {
      pen.setTransform(base);
      pen.translate(0, horizon);
      pen.scale(1, -1);
      pen.drawImage(sheet, 0, 0, width, deep);
    }
    pen.setTransform(base);
  },
});
