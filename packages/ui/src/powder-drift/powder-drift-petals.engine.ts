// Petals: marigold and jasmine, which turn over as they fall.
import { mixRgb, type Rgb } from "../../lib/background/background";
import { black, createDrift, filled, ink, type Sprite, stamp, white } from "./powder-drift.engine";

/** A marigold petal: a short fan with a frilled tip, deeper in colour at its base. */
const marigold = (color: Rgb): Sprite =>
  stamp(1.6, (pen) => {
    const deep = mixRgb(color, black, 0.3);
    pen.fillStyle = filled(pen.createLinearGradient(0, 1.2, 0, -1.2), [
      [0, deep],
      [0.55, color],
      [1, mixRgb(color, white, 0.15)],
    ]);
    pen.beginPath();
    pen.moveTo(0, 1.25);
    pen.bezierCurveTo(-0.6, 0.9, -1.15, 0, -1, -0.75);
    // The frilled tip: small scallops across the top.
    for (let i = 0; i < 5; i++) {
      const middle = -0.8 + 0.4 * i;
      const to = -0.6 + 0.4 * i;
      pen.quadraticCurveTo(
        middle,
        -1.23 - 0.22 * Math.cos(middle * 1.3),
        to,
        -0.8 - 0.15 * Math.cos(to * 1.3),
      );
    }
    pen.bezierCurveTo(1.15, 0, 0.6, 0.9, 0, 1.25);
    pen.fill();
    pen.strokeStyle = ink(deep, 0.45);
    pen.lineWidth = 0.06;
    pen.beginPath();
    pen.moveTo(0, 1.1);
    pen.quadraticCurveTo(0.05, 0, 0, -0.8);
    pen.stroke();
  });

/** A jasmine petal: slender and pale, with the colour only at its edge and base. */
const jasmine = (color: Rgb): Sprite =>
  stamp(1.6, (pen) => {
    const pale = mixRgb(color, white, 0.82);
    pen.fillStyle = filled(pen.createLinearGradient(0, 1.3, 0, -1.3), [
      [0, mixRgb(color, white, 0.45)],
      [0.35, pale],
      [1, mixRgb(pale, white, 0.4)],
    ]);
    pen.beginPath();
    pen.moveTo(0, 1.35);
    pen.bezierCurveTo(-0.7, 0.7, -0.6, -0.9, 0, -1.35);
    pen.bezierCurveTo(0.6, -0.9, 0.7, 0.7, 0, 1.35);
    pen.fill();
    pen.strokeStyle = ink(mixRgb(color, black, 0.15), 0.7);
    pen.lineWidth = 0.08;
    pen.stroke();
  });

/** Draws petals. */
export const createPetals = createDrift({
  main: (color) => [marigold(color), jasmine(color)],
  tumbles: true,
  tints: (color) => [mixRgb(color, black, 0.3), white],
});
