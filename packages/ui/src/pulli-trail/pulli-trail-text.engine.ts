// The letters of a word, stamped along the way and left to fade, or in a chain behind the pointer.
import { clamp, inkOf } from "../../lib/background/background";
import { colorAt, makeChain, type Spot, withPen } from "./pulli-trail.engine";

interface Stamp extends Spot {
  letter: string;
  age: number;
  turn: number;
  tint: number;
}

export const createText = withPen((pen) => {
  let stamps: Stamp[] = [];
  let chain = makeChain(1);
  let letters: string[] = [];
  let widths: number[] = [];
  let index = 0;
  let from: Spot = { x: 0, y: 0 };
  let shown = 0;

  const draw = (letter: string, { x, y }: Spot, turn: number, scale: number) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(scale, scale);
    pen.fillText(letter, 0, 0);
    pen.restore();
  };

  return {
    prepare({ look, font, head }) {
      // By letters as people count them, so a letter and its accent stay together.
      letters =
        typeof Intl.Segmenter === "function"
          ? [...new Intl.Segmenter().segment(look.text)].map((part) => part.segment)
          : [...look.text];
      if (letters.length === 0) letters = [" "];
      pen.font = `600 ${look.size}px ${font}`;
      widths = letters.map((letter) =>
        Math.max(look.size * 0.3, pen.measureText(letter).width + look.size * 0.06),
      );
      chain = makeChain(letters.length);
      chain.gather(head);
    },
    begin({ head }) {
      stamps = [];
      index = 0;
      shown = 0;
      from = { x: head.x, y: head.y };
      chain.gather(head);
    },
    frame(scene, seconds) {
      const { look, head, pointer, font } = scene;
      pen.font = `600 ${look.size}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      if (look.textMode === "follow") {
        const stays = pointer.inside && pointer.rested < 0.5;
        shown = clamp(shown + (stays ? seconds / 0.15 : -seconds / look.length), 0, 1);
        // The letters hang back from the pointer, in reading order, each its own width apart.
        let lead: Spot = { x: head.x + look.size * 0.7, y: head.y + look.size * 0.9 };
        letters.forEach((letter, i) => {
          const point = chain.points[i];
          if (!point) return;
          const near = 1 - Math.exp(-seconds * (26 / (0.4 + look.length)) * (1 - i * 0.02));
          const [dx, dy] = [lead.x - point.x, lead.y - point.y];
          point.x += dx * near;
          point.y += dy * near;
          pen.fillStyle = inkOf(colorAt(scene, i / Math.max(1, letters.length - 1)));
          pen.globalAlpha = clamp(shown * 2 - i / letters.length, 0, 1);
          draw(letter, point, clamp(dy * 0.012, -0.5, 0.5), 1);
          const gap = ((widths[i] ?? 0) + (widths[i + 1] ?? 0)) / 2;
          lead = { x: point.x + gap, y: point.y };
        });
        return shown > 0;
      }
      for (const stamp of stamps) stamp.age += seconds;
      for (let i = 0; i < 40; i++) {
        const gap =
          ((widths[index % letters.length] ?? 0) + (widths[(index + 1) % letters.length] ?? 0)) / 2;
        const [dx, dy] = [head.x - from.x, head.y - from.y];
        const far = Math.hypot(dx, dy);
        if (far < gap) break;
        from = { x: from.x + (dx / far) * gap, y: from.y + (dy / far) * gap };
        // Going back over the page it still reads the right way up.
        let turn = Math.atan2(dy, dx);
        if (Math.abs(turn) > Math.PI / 2) turn += turn > 0 ? -Math.PI : Math.PI;
        stamps.push({
          ...from,
          turn,
          letter: letters[index % letters.length] ?? "",
          tint: (index % letters.length) / Math.max(1, letters.length - 1),
          age: 0,
        });
        index++;
      }
      stamps = stamps.filter((stamp) => stamp.age < look.length);
      for (const stamp of stamps) {
        const at = stamp.age / look.length;
        const up = clamp(stamp.age / 0.16, 0, 1) - 1;
        pen.fillStyle = inkOf(colorAt(scene, stamp.tint));
        pen.globalAlpha = clamp((1 - at) * 2.2, 0, 1);
        draw(
          stamp.letter,
          { x: stamp.x, y: stamp.y + at ** 3 * look.size * 0.5 },
          stamp.turn,
          Math.max(0, 1 + 2.9 * up ** 3 + 1.9 * up ** 2),
        );
      }
      return stamps.length > 0;
    },
  };
});
