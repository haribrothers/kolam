// Pictures dropped along the way, like photos dealt onto a table. Each springs up, rests and
// shrinks out in the order it came. Without pictures, blank cards in the two colours fall instead.
import { clamp, inkOf, scatter } from "../../lib/background/background";
import { colorAt, every, type Spot, withPen } from "./pulli-trail.engine";

interface Card extends Spot {
  age: number;
  index: number;
  turn: number;
}

export const createImage = withPen((pen) => {
  let cards: Card[] = [];
  let dealt = 0;
  const drops = every((spot, turn) => {
    // A slight lean toward the way the pointer went, and a little of its own.
    const lean = Math.cos(turn) * 0.09 + (scatter(dealt, 6) - 0.5) * 0.16;
    cards.push({ ...spot, age: 0, index: dealt++, turn: lean });
  });

  return {
    begin(scene) {
      cards = [];
      drops.restart(scene);
    },
    frame(scene, seconds) {
      const { look, images, palette } = scene;
      const life = 0.35 + look.length * 1.6;
      for (const card of cards) card.age += seconds;
      drops.along(scene, look.size * 0.72);
      cards = cards.filter((card) => card.age < life).slice(-14);
      for (const card of cards) {
        const image = images[card.index % Math.max(1, images.length)];
        const wide = look.size;
        const ratio = image?.naturalWidth ? image.naturalHeight / image.naturalWidth : 0.75;
        const high = wide * clamp(ratio, 0.6, 1.4);
        const up = clamp(card.age / 0.3, 0, 1) - 1;
        const spring = 1 + 2.6 * up ** 3 + 1.6 * up ** 2;
        const out = clamp((card.age - life + 0.38) / 0.38, 0, 1);
        const scale = Math.max(0, spring * (1 - out ** 3));
        if (scale <= 0.01) continue;
        const corner = wide * 0.07;
        pen.save();
        pen.translate(card.x, card.y);
        pen.rotate(card.turn * (0.4 + 0.6 * spring) + out * 0.12);
        pen.scale(scale, scale);
        /** A white edge round it, as a print has, and a soft shadow under that. */
        const border = Math.max(2, wide * 0.03);
        box(
          -wide / 2 - border,
          -high / 2 - border,
          wide + border * 2,
          high + border * 2,
          corner + border,
        );
        pen.shadowColor = inkOf(palette.dark ? palette.ground : palette.text, 0.3);
        pen.shadowBlur = 18 * scene.ratio;
        pen.shadowOffsetY = 6 * scene.ratio;
        pen.fillStyle = inkOf(palette.dark ? palette.text : palette.ground);
        pen.fill();
        pen.shadowColor = "transparent";
        box(-wide / 2, -high / 2, wide, high, corner);
        if (image) {
          pen.clip();
          const [w, h] = [image.naturalWidth, image.naturalHeight];
          const fit = Math.min(w / wide, h / high);
          const [cutW, cutH] = [wide * fit, high * fit];
          pen.imageSmoothingQuality = "high";
          pen.drawImage(
            image,
            (w - cutW) / 2,
            (h - cutH) / 2,
            cutW,
            cutH,
            -wide / 2,
            -high / 2,
            wide,
            high,
          );
        } else {
          pen.fillStyle = inkOf(colorAt(scene, card.index % 2));
          pen.fill();
        }
        pen.restore();
      }
      return cards.length > 0;

      function box(left: number, top: number, w: number, h: number, bend: number) {
        pen.beginPath();
        pen.moveTo(left + bend, top);
        pen.arcTo(left + w, top, left + w, top + h, bend);
        pen.arcTo(left + w, top + h, left, top + h, bend);
        pen.arcTo(left, top + h, left, top, bend);
        pen.arcTo(left, top, left + w, top, bend);
        pen.closePath();
      }
    },
  };
});
