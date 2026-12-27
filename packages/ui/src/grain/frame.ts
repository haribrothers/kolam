// Draws the grain at any size, for the site's downloads. Never installed.
import { seeded } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame } from "../../system/frame";
import { type GrainProps, grainContrast, grainShare } from "./styles";

type Look = Required<Pick<GrainProps, "opacity" | "size" | "color">>;

/** How many specks a tile of noise has on each side: enough that no eye finds the repeat. */
const side = 512;

export const createFrame = elementsFrame<Look>({
  colors: (look) => [tokenColor(look.color)],
  // It never moves, so any clip of it loops.
  period: () => 1,
  paint(pen, _moment, { settings: look, palette, width, height }) {
    const [r, g, b] = palette.colors[0] ?? palette.text;
    const random = seeded(7);
    const tile = document.createElement("canvas");
    tile.width = side;
    tile.height = side;
    const noise = tile.getContext("2d");
    if (!noise) return;
    const specks = noise.createImageData(side, side);
    const [stretch, less] = grainContrast;
    for (let at = 0; at < specks.data.length; at += 4) {
      // Values near the middle are the most common, as in the component's own noise.
      const value = (random() + random() + random()) / 3;
      specks.data.set([r, g, b, 255 * Math.min(1, Math.max(0, value * stretch - less))], at);
    }
    noise.putImageData(specks, 0, 0);
    const grain = pen.createPattern(tile, "repeat");
    if (!grain) return;
    grain.setTransform(new DOMMatrix().scale(look.size));
    pen.globalAlpha = grainShare(look.opacity);
    pen.fillStyle = grain;
    pen.fillRect(0, 0, width, height);
    pen.globalAlpha = 1;
  },
});
