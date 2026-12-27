// How a bead looks, loose or in the bowl.
import { mixRgb, type Rgb } from "../../lib/background/background";
import {
  black,
  filled,
  ink,
  type SpeckArt,
  type Sprite,
  softDisc,
  stamp,
  turn,
  white,
} from "./powder-drift.engine";

/** A glossy bead: lit from the top left, darker at its far edge, with a small soft highlight. */
const bead = (color: Rgb): Sprite =>
  stamp(1, (pen) => {
    pen.fillStyle = filled(pen.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1), [
      [0, mixRgb(color, white, 0.35)],
      [0.45, color],
      [0.92, mixRgb(color, black, 0.38)],
      [1, mixRgb(color, black, 0.45)],
    ]);
    pen.beginPath();
    pen.arc(0, 0, 0.98, 0, turn);
    pen.fill();
    softDisc(pen, -0.38, -0.42, 0.3, white, 0.85, 0.25);
    // The light the bead throws back from the floor, along its lower edge.
    pen.strokeStyle = ink(mixRgb(color, white, 0.25), 0.35);
    pen.lineWidth = 0.08;
    pen.beginPath();
    pen.arc(0, 0, 0.84, Math.PI * 0.2, Math.PI * 0.8);
    pen.stroke();
  });

export const beadArt: SpeckArt = {
  main: (color) => [bead(color)],
  solid: true,
  tints: (color) => [white, black, mixRgb(color, black, 0.45)],
};
