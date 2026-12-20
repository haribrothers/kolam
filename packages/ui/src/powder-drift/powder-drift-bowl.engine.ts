// The bowl: beads that fall, collide, pile up and come to rest, and can be picked up and shaken.

import { type BackgroundScene, type CreatePainter, seeded } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import {
  black,
  nearby,
  type Speck,
  type Sprite,
  softDisc,
  spriteSet,
  stamp,
} from "./powder-drift.engine";
import { beadArt } from "./powder-drift-bead.engine";
import type { PowderDriftLook } from "./styles";

type Scene = BackgroundScene<PowderDriftLook>;

/** A bowl with beads in it. */
interface Bowl {
  specks: Speck[];
  W: number;
  H: number;
  /** The bead the pointer holds. */
  held: Speck | undefined;
  /** Seconds since it was shaken. */
  shakeAge: number;
}

/** The most beads, whatever the count asks for. */
const mostBeads = 360;

const shakeSeconds = 0.7;
const turn = Math.PI * 2;

/** Moves the beads on, in three smaller steps so that a pile rests without shaking. */
const step = (
  bowl: Bowl,
  look: PowderDriftLook,
  pointer: Scene["pointer"] | undefined,
  dt: number,
) => {
  const { specks, held, W, H } = bowl;
  const h = dt / 3;
  const air = Math.exp(-0.3 * h);
  const cell = 2 * specks.reduce((most, speck) => Math.max(most, speck.r), 1);
  const pushing = pointer?.inside && look.pointer !== "none" && !held;
  for (let sub = 0; sub < 3; sub++) {
    const sway =
      bowl.shakeAge < shakeSeconds
        ? Math.sin(bowl.shakeAge * turn * 4) * 2200 * (1 - bowl.shakeAge / shakeSeconds)
        : 0;
    bowl.shakeAge += h;
    for (const speck of specks) {
      if (speck === held && pointer) {
        const { x, y, vx, vy } = pointer;
        Object.assign(speck, { x, y, vx, vy });
        continue;
      }
      let [ax, ay] = [sway, 1500 * look.gravity];
      if (pushing && pointer) {
        const dx = speck.x - pointer.x;
        const dy = speck.y - pointer.y;
        const away = Math.hypot(dx, dy);
        if (away < look.pointerRadius && away > 0.5) {
          const share = (1 - away / look.pointerRadius) ** 2 * look.pointerStrength;
          ax += ((dx / away) * 2600 + (pointer.vx - speck.vx) * 6) * share;
          ay += ((dy / away) * 2600 + (pointer.vy - speck.vy) * 6) * share;
        }
      }
      speck.vx = (speck.vx + ax * h) * air;
      speck.vy = (speck.vy + ay * h) * air;
      speck.x += speck.vx * h;
      speck.y += speck.vy * h;
    }
    // Beads against beads, found through a grid of cells two radii wide.
    const near = nearby(specks, cell);
    for (let pass = 0; pass < 2; pass++) {
      for (const speck of specks) {
        near(speck, (other) => collide(speck, other, held, look.bounce, pass === 0));
      }
    }
    for (const speck of specks) if (speck !== held) bound(speck, look.bounce, W, H);
  }
};

function collide(a: Speck, b: Speck, held: Speck | undefined, bounce: number, impulse: boolean) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.r + b.r;
  const apart = Math.hypot(dx, dy);
  if (apart >= reach || apart < 1e-3) return;
  const [nx, ny] = [dx / apart, dy / apart];
  // A held bead doesn't move; the other takes the whole correction.
  const wa = a === held ? 0 : b === held ? 1 : 0.5;
  const wb = 1 - wa;
  a.x -= nx * (reach - apart) * wa;
  a.y -= ny * (reach - apart) * wa;
  b.x += nx * (reach - apart) * wb;
  b.y += ny * (reach - apart) * wb;
  const [rx, ry] = [b.vx - a.vx, b.vy - a.vy];
  const along = rx * nx + ry * ny;
  if (!impulse || along >= 0) return;
  // Slow contacts don't bounce, so a resting pile settles instead of buzzing. The rest is
  // friction between the beads.
  const kick = -(1 + (along > -60 ? 0 : bounce)) * along;
  const ix = nx * kick - (rx - along * nx) * 0.08;
  const iy = ny * kick - (ry - along * ny) * 0.08;
  a.vx -= ix * wa;
  a.vy -= iy * wa;
  b.vx += ix * wb;
  b.vy += iy * wb;
}

/** Keeps a bead inside the box and on the bowl's curved floor. */
function bound(speck: Speck, bounce: number, W: number, H: number) {
  const { r } = speck;
  if (speck.x < r || speck.x > W - r) {
    const wall = speck.x < r ? r : W - r;
    if ((speck.x - wall) * speck.vx > 0) speck.vx *= -bounce;
    speck.x = wall;
  }
  speck.y = Math.max(-H * 2, speck.y);
  const u = speck.x / (W / 2) - 1;
  const rise = Math.min(H * 0.2, W * 0.1);
  // The floor's normal, pointing up out of it.
  const slope = (-4 * rise * u) / W;
  const length = Math.hypot(slope, 1);
  const [nx, ny] = [slope / length, -1 / length];
  const depth = (speck.y - (H - 1 - rise * u * u)) / length + r;
  if (depth <= 0) return;
  speck.x += nx * depth;
  speck.y += ny * depth;
  const along = speck.vx * nx + speck.vy * ny;
  const kick = along < 0 ? (1 + (along > -60 ? 0 : bounce)) * along : 0;
  speck.vx -= kick * nx;
  speck.vy -= kick * ny;
  // Friction along the floor.
  const slide = (speck.vy * nx - speck.vx * ny) * 0.03;
  speck.vx += slide * ny;
  speck.vy -= slide * nx;
}

/** Draws the bowl of beads: a painter of its own, as it needs none of what the loose specks do. */
export const createBowl: CreatePainter<PowderDriftLook> = (canvas) => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  let sprites: ReturnType<typeof spriteSet>[] = [];
  let shadow: Sprite | undefined;
  let spritesOf = "";
  let built = "";
  let clock = 0;
  const bowl: Bowl = {
    specks: [],
    W: 0,
    H: 0,
    held: undefined,
    shakeAge: Number.POSITIVE_INFINITY,
  };

  /** The beads, drawn from the same numbers the loose specks are, so the bowl looks as it did. */
  const build = (look: PowderDriftLook, count: number) => {
    const random = seeded(108);
    bowl.specks = Array.from({ length: count }, () => {
      const draws = Array.from({ length: 15 }, random);
      const variety = 1 + look.sizeVariety * ((draws[0] ?? 0) * 1.6 - 0.8) * 0.5;
      return {
        ...({} as Speck),
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        z: 1,
        r: Math.max(3, look.size * variety),
        color: Math.floor((draws[3] ?? 0) * 2.999),
        shape: Math.floor((draws[4] ?? 0) * 4),
        phase: (draws[5] ?? 0) * Math.PI * 2,
        rate: 0.08 + (draws[6] ?? 0) * 0.37,
      };
    });
    bowl.held = undefined;
  };

  /** Drops the beads in and lets them come to rest: at once for the still frame or no entrance. */
  const fill = (look: PowderDriftLook, atRest: boolean) => {
    const drop = seeded(5);
    for (const speck of bowl.specks) {
      speck.x = speck.r + drop() * (bowl.W - 2 * speck.r);
      speck.y = -drop() * bowl.H * (atRest ? 1.2 : 1.6) - speck.r;
    }
    if (atRest) settle(look);
  };
  const settle = (look: PowderDriftLook) => {
    bowl.shakeAge = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 260; i++) step(bowl, look, undefined, 1 / 60);
    for (const speck of bowl.specks) Object.assign(speck, { vx: 0, vy: 0 });
  };
  const countOf = ({ settings: look, coarse }: Scene) =>
    Math.round(Math.max(1, Math.min(mostBeads, look.count / (coarse ? 2 : 1))));

  return {
    colors: ({ color1, color2, color3 }) => [color1, color2, color3].map(tokenColor),
    tints: ({ colors }) => colors.flatMap((color) => beadArt.tints?.(color) ?? []),
    prepare(scene) {
      const { settings: look, palette, width, height, still } = scene;
      const drawn = JSON.stringify(palette);
      if (drawn !== spritesOf) {
        spritesOf = drawn;
        sprites = palette.colors.map((color) => spriteSet(beadArt, look, color, palette.ground));
        shadow ??= stamp(1, (one) => softDisc(one, 0, 0, 1, black, 0.5, 0.2));
      }
      const wider = width / (bowl.W || width);
      [bowl.W, bowl.H] = [width, height];
      const layout = JSON.stringify([countOf(scene), look.size, look.sizeVariety]);
      if (layout !== built) {
        build(look, countOf(scene));
        if (!still) fill(look, look.intro === "none");
      } else for (const speck of bowl.specks) speck.x *= wider;
      built = layout;
      if (still) fill(look, true);
    },
    advance(seconds, { settings: look, pointer }) {
      // Small steps, so any stretch of time moves the beads the way the screen does.
      const steps = Math.ceil(seconds * 30 - 1e-6);
      for (let i = 0; i < steps; i++) {
        clock += seconds / steps;
        step(bowl, look, pointer, seconds / steps);
      }
    },
    draw({ settings: look, pointer, ratio }) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      const place = (
        sprite: Sprite | undefined,
        x: number,
        y: number,
        r: number,
        alpha: number,
      ) => {
        if (alpha <= 0.003 || !sprite) return;
        const half = r * sprite.extent;
        pen.globalAlpha = Math.min(1, alpha);
        pen.drawImage(sprite.canvas, x - half, y - half, half * 2, half * 2);
      };
      const shown = bowl.specks.map((speck) => {
        const wave = 0.5 + 0.5 * Math.sin(Math.PI * 2 * speck.rate * clock + speck.phase);
        return { speck, alpha: look.opacity * (1 - look.twinkle * 0.75 * wave) };
      });
      // Beads first lay their shadows, so no shadow falls across a bead in front.
      for (const { speck, alpha } of shown) {
        if (!shadow) break;
        const { x, y, r } = speck;
        pen.globalAlpha = alpha * 0.45;
        pen.drawImage(shadow.canvas, x - r * 1.05, y + r * 0.45, r * 2.1, r * 0.9);
      }
      for (const { speck, alpha } of shown) {
        const { x, y, r, shape } = speck;
        // With the spread by the pointer, the colour goes by how far each bead is from it.
        const at = pointer.inside ? pointer : { x: bowl.W / 2, y: bowl.H / 2 };
        const band = Math.hypot(x - at.x, y - at.y) / (look.pointerRadius * 1.2);
        const set =
          sprites[look.colorSpread === "pointer" ? Math.min(2, Math.floor(band)) : speck.color];
        if (!set) continue;
        if (look.glow > 0) place(set.glow, x, y, r * (3 + 4 * look.glow), alpha * look.glow * 0.5);
        place(set.main[shape % set.main.length], x, y, r, alpha);
      }
      pen.globalAlpha = 1;
    },
    press(x, y) {
      const reach = (speck: Speck) => Math.hypot(speck.x - x, speck.y - y) - speck.r;
      const held = bowl.specks.reduce((best, speck) => (reach(speck) < reach(best) ? speck : best));
      bowl.held = reach(held) < 14 ? held : undefined;
      return bowl.held !== undefined;
    },
    letGo({ pointer }) {
      if (bowl.held) {
        const scale = Math.min(1, 2400 / Math.max(1, Math.hypot(pointer.vx, pointer.vy)));
        Object.assign(bowl.held, { vx: pointer.vx * scale, vy: pointer.vy * scale });
      }
      bowl.held = undefined;
    },
    act(_shake, { settings: look }) {
      bowl.shakeAge = 0;
      const kick = seeded(Math.floor(clock * 977) + 1);
      for (const speck of bowl.specks) {
        speck.vy -= (350 + kick() * 550) * Math.max(0.4, look.gravity);
        speck.vx += (kick() - 0.5) * 300;
      }
    },
    save: () => structuredClone({ width: bowl.W, height: bowl.H, clock, specks: bowl.specks }),
    restore(saved, scene) {
      const moment = structuredClone(saved) as { width: number; clock: number; specks: Speck[] };
      ({ clock, specks: bowl.specks } = moment);
      if (moment.width !== bowl.W) {
        for (const speck of bowl.specks) speck.x *= bowl.W / moment.width;
        settle(scene.settings);
      }
    },
    release() {
      for (const { main, glow } of sprites)
        for (const sprite of [...main, glow]) sprite.canvas.width = 0;
    },
  };
};
