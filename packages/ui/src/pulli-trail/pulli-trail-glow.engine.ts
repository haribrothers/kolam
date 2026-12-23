// Light that pours from the pointer: soft drops of it that sink and spread as they cool from the
// first colour to the second.
import {
  clamp,
  inkOf,
  mixRgb,
  pictureOf,
  type Rgb,
  scatter,
} from "../../lib/background/background";
import { colorAt, every, type Spot, withPen } from "./pulli-trail.engine";

interface Drop extends Spot {
  age: number;
  vx: number;
  vy: number;
  seed: number;
}

/** How many steps of cooling are drawn ready to stamp. */
const shades = 12;

export const createGlow = withPen((pen) => {
  let drops: Drop[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let core: HTMLCanvasElement | undefined;
  let speed = { x: 0, y: 0 };
  const poured = every((spot, _turn, index) =>
    drops.push({
      ...spot,
      age: 0,
      seed: index,
      vx: speed.x * 0.05 + (scatter(index, 1) - 0.5) * 26,
      vy: speed.y * 0.05 + 14 + scatter(index, 2) * 26,
    }),
  );
  const spriteOf = (color: Rgb, alpha: number) =>
    pictureOf(64, 64, 2, (brush) => {
      const light = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i <= 8; i++)
        light.addColorStop(
          i / 8,
          inkOf(color, alpha * Math.exp(-((i / 8) ** 2) * 3) * (1 - (i / 8) ** 2)),
        );
      brush.fillStyle = light;
      brush.fillRect(0, 0, 64, 64);
    });

  return {
    prepare(scene) {
      const strength = scene.palette.dark ? 0.24 : 0.2;
      sprites = Array.from({ length: shades }, (_, i) =>
        spriteOf(colorAt(scene, i / (shades - 1)), strength),
      );
      core = spriteOf(
        scene.palette.dark ? mixRgb(scene.color, scene.palette.text, 0.65) : scene.color,
        0.75,
      );
    },
    begin(scene) {
      drops = [];
      poured.restart(scene);
    },
    frame(scene, seconds) {
      const { look, head, pointer, palette } = scene;
      const life = look.length * 1.4;
      speed = { x: head.vx, y: head.vy };
      poured.along(scene, Math.max(3, look.size * 0.07));
      drops = drops.filter((drop) => drop.age < life);
      // Light adds up on a dark page. On a light one it tints, as light through coloured glass.
      pen.globalCompositeOperation = palette.dark ? "lighter" : "multiply";
      for (const drop of drops) {
        drop.age += seconds;
        const at = clamp(drop.age / life, 0, 1);
        const slow = Math.exp(-seconds * 1.6);
        drop.vx *= slow;
        drop.vy *= slow;
        drop.x += drop.vx * seconds;
        drop.y += drop.vy * seconds;
        const sprite = sprites[Math.min(shades - 1, Math.floor(at ** 0.8 * shades))];
        const wide = look.size * (0.6 + 0.7 * at) * (0.8 + 0.4 * scatter(drop.seed, 3));
        pen.globalAlpha = (1 - at) ** 1.6 * Math.min(1, drop.age / 0.05);
        if (sprite) pen.drawImage(sprite, drop.x - wide / 2, drop.y - wide / 2, wide, wide);
      }
      // The hot middle goes out as the pointer rests.
      const hot =
        clamp(1 - pointer.rested / (look.length * 0.8), 0, 1) * (pointer.inside ? 1 : 0.5);
      if (core && hot > 0) {
        const wide = look.size * 0.5;
        pen.globalAlpha = hot;
        pen.drawImage(core, head.x - wide / 2, head.y - wide / 2, wide, wide);
      }
      return drops.length > 0 || hot > 0;
    },
  };
});
