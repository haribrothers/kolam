// Powder: soft specks with loose grains round them, or plain squares, rings or sparkles.
import { inkOf, mixRgb, type Rgb, seeded } from "../../lib/background/background";
import { createDrift, type Sprite, softDisc, stamp, turn } from "./powder-drift.engine";
import type { PowderDriftLook } from "./styles";

/**
 * A soft speck of powder with a few loose grains round it. Grey powder on a light page is drawn as
 * chalk: nearly the page's own colour with a faint rim, so it reads as rice flour lying there
 * rather than as a dark dot.
 */
function powderSprite(color: Rgb, ground: Rgb | undefined, seed: number): Sprite {
  const random = seeded(seed);
  return stamp(2, (pen) => {
    const grain = (x: number, y: number, radius: number, alpha: number) => {
      if (ground) {
        softDisc(pen, x, y, radius * 1.18, mixRgb(ground, color, 0.6), alpha * 0.8, 0.62);
        softDisc(pen, x, y, radius, mixRgb(ground, color, 0.1), alpha, 0.7);
      } else softDisc(pen, x, y, radius, color, alpha, 0.45);
    };
    grain(0, 0, 1, 1);
    for (let grains = 5 + Math.floor(random() * 5); grains > 0; grains--) {
      const angle = random() * turn;
      const reach = 0.7 + random() * 1.1;
      grain(
        Math.cos(angle) * reach,
        Math.sin(angle) * reach,
        (ground ? 0.14 : 0.12) + random() * 0.2,
        ground ? 0.7 : 0.55 + random() * 0.4,
      );
    }
  });
}

/** Whether a colour is a near-grey much darker than a light page, so powder is drawn as chalk. */
const isChalk = (color: Rgb, ground: Rgb) =>
  Math.max(...color) - Math.min(...color) < 40 &&
  Math.min(...ground) > 200 &&
  Math.min(...ground) - Math.max(...color) > 90;

/** The other shapes a speck can take, in speck radii. */
const shapes: Record<Exclude<PowderDriftLook["dot"], "round">, (color: Rgb) => Sprite> = {
  square: (color) =>
    stamp(1, (pen) => {
      pen.fillStyle = inkOf(color);
      pen.fillRect(-0.85, -0.85, 1.7, 1.7);
    }),
  ring: (color) =>
    stamp(1.9, (pen) => {
      pen.strokeStyle = inkOf(color);
      pen.lineWidth = 0.42;
      pen.beginPath();
      pen.arc(0, 0, 1.45, 0, Math.PI * 2);
      pen.stroke();
    }),
  // Four points with hollow sides.
  sparkle: (color) =>
    stamp(2.6, (pen) => {
      pen.fillStyle = inkOf(color);
      pen.beginPath();
      pen.moveTo(0, -2.5);
      for (const [x, y] of [
        [2.5, 0],
        [0, 2.5],
        [-2.5, 0],
        [0, -2.5],
      ] as const)
        pen.quadraticCurveTo(0, 0, x, y);
      pen.fill();
    }),
};

const soft = (color: Rgb, ground: Rgb) =>
  isChalk(color, ground) ? mixRgb(ground, color, 0.3) : color;

/** Draws powder. */
export const createPowder = createDrift({
  main: (color, ground, { dot }) =>
    dot === "round"
      ? [0, 1, 2, 3].map((i) =>
          powderSprite(color, isChalk(color, ground) ? ground : undefined, 17 + i * 31),
        )
      : [shapes[dot](isChalk(color, ground) ? mixRgb(ground, color, 0.55) : color)],
  soft,
});
