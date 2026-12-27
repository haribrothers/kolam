// Stars that wander, gather or fall: a bright point in a soft halo, with a cross of light.
import { mixRgb, type Rgb } from "../../lib/background/background";
import {
  createDrift,
  filled,
  type Sprite,
  softDisc,
  stamp,
  turn,
  white,
} from "./powder-drift.engine";

/** A star's core: a bright point, whiter at its heart, in a soft halo. */
const star = (color: Rgb): Sprite =>
  stamp(1.6, (pen) => {
    softDisc(pen, 0, 0, 1.6, color, 0.35, 0.05);
    softDisc(pen, 0, 0, 0.75, color, 1, 0.5);
    softDisc(pen, 0, 0, 0.35, mixRgb(color, white, 0.5), 1, 0.5);
  });

/** Two thin strokes through the centre that fade to nothing at their ends. */
const flare = (color: Rgb): Sprite =>
  stamp(1, (pen) => {
    for (const [x, y] of [
      [1, 0],
      [0, 1],
    ] as const) {
      pen.fillStyle = filled(pen.createLinearGradient(-x, -y, x, y), [
        [0, color, 0],
        [0.5, mixRgb(color, white, 0.3), 0.9],
        [1, color, 0],
      ]);
      pen.beginPath();
      pen.ellipse(0, 0, x || 0.035, y || 0.035, 0, 0, turn);
      pen.fill();
    }
  });

/** Draws stars. */
export const createStars = createDrift({
  main: (color) => [star(color)],
  flare,
  tints: (color) => [mixRgb(color, white, 0.5)],
});
