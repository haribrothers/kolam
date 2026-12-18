// Draws the powder drift on a 2D canvas: specks that wander, fall, rise, gather into a ring or pile
// into a bowl as beads, stamped from small sprites in theme colours.
import {
  type BackgroundPainter,
  type BackgroundScene,
  mixRgb,
  type Rgb,
  seeded,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { PowderDriftLook } from "./styles";

/** The most specks drawn, and the most beads in the bowl, whatever the count asks for. */
const mostSpecks = 1500;
const mostBeads = 360;
/** The most links drawn in a frame, and the most each speck takes part in. */
const mostLinks = 2400;
const linksEach = 3;
/** The most specks the bottom edge's pile holds, and how wide each step of its height is. */
const mostPile = 700;
const pileStep = 4;
/** Seconds a speck rests on the bottom edge before it starts to fade, and the fade. */
const pileRest = 24;
const pileFade = 8;
/** Seconds a burst takes to brighten, holds, then fades; and the least time between two. */
const burstRise = 0.7;
const burstHold = 0.3;
const burstFade = 1.6;
const burstGap = 0.9;
const burstSpecks = 54;
/** Seconds the entrance spreads its specks over, and each speck's flight. */
const introSpread = 1.2;
const introFlight = 1.5;
/** Seconds without the pointer before the gather ring moves by itself. */
const idleSeconds = 1.5;
const shakeSeconds = 0.7;
/** Twinkle cycles a second at most: a full brighten and dim each, so under 3 changes a second. */
const twinkleFastest = 0.45;
const turn = Math.PI * 2;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => clamp01(value) ** 2 * (3 - 2 * clamp01(value));

// The small pictures each speck is stamped from: drawn once for each colour, then placed many
// times a frame, which is far cheaper than drawing every speck as a path.

/** One stamp, and how far it reaches past the speck's radius on each side. */
interface Sprite {
  canvas: HTMLCanvasElement;
  extent: number;
}

interface SpriteSet {
  /** Powder and petals come in a few shapes, so the specks differ. */
  main: Sprite[];
  /** A soft disc for the nearest specks when there is depth. */
  near: Sprite;
  /** A wide soft halo behind each speck. */
  glow: Sprite;
  /** The cross of light a star throws. */
  flare: Sprite;
}

/** Canvas pixels across one stamp: enough for the largest bead at twice the CSS pixel. */
const spritePixels = 96;
const white: Rgb = [255, 255, 255];
const black: Rgb = [0, 0, 0];

/** A colour at an opacity, as the hex value a canvas takes. */
const ink = (color: Rgb, alpha = 1) =>
  `#${[...color, clamp01(alpha) * 255].map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

type Stops = readonly (readonly [at: number, color: Rgb, alpha?: number])[];
type Pen = CanvasRenderingContext2D;

const filled = (gradient: CanvasGradient, stops: Stops) => {
  for (const [at, color, alpha] of stops) gradient.addColorStop(at, ink(color, alpha));
  return gradient;
};

/** A stamp drawn in speck radii: the centre is 0, 0 and the radius is 1. */
function stamp(extent: number, paint: (pen: Pen) => void): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = spritePixels;
  canvas.height = spritePixels;
  const pen = canvas.getContext("2d");
  if (pen) {
    const scale = spritePixels / 2 / extent;
    pen.setTransform(scale, 0, 0, scale, spritePixels / 2, spritePixels / 2);
    paint(pen);
  }
  return { canvas, extent };
}

function disc(pen: Pen, x: number, y: number, radius: number, stops: Stops) {
  pen.fillStyle = filled(pen.createRadialGradient(x, y, 0, x, y, radius), stops);
  pen.beginPath();
  pen.arc(x, y, radius, 0, turn);
  pen.fill();
}

const softDisc = (
  pen: Pen,
  x: number,
  y: number,
  radius: number,
  color: Rgb,
  alpha: number,
  hardness: number,
) =>
  disc(pen, x, y, radius, [
    [0, color, alpha],
    [hardness, color, alpha],
    [1, color, 0],
  ]);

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

/** Whether a colour is a near-grey much darker than a light page, so powder is drawn as chalk. */
const isChalk = (color: Rgb, ground: Rgb) =>
  Math.max(...color) - Math.min(...color) < 40 &&
  Math.min(...ground) > 200 &&
  Math.min(...ground) - Math.max(...color) > 90;

/** Every stamp a style needs, in one colour. */
function spriteSet(style: PowderDriftLook["style"], color: Rgb, ground: Rgb): SpriteSet {
  const chalk = style === "powder" && isChalk(color, ground);
  const soft = chalk ? mixRgb(ground, color, 0.3) : color;
  return {
    main: {
      powder: () =>
        [0, 1, 2, 3].map((i) => powderSprite(color, chalk ? ground : undefined, 17 + i * 31)),
      petals: () => [marigold(color), jasmine(color)],
      stars: () => [star(color)],
      beads: () => [bead(color)],
    }[style](),
    near: stamp(1, (pen) =>
      disc(pen, 0, 0, 1, [
        [0, soft, 0.55],
        [0.75, soft, 0.7],
        [0.9, soft, 0.45],
        [1, soft, 0],
      ]),
    ),
    glow: stamp(1, (pen) =>
      disc(pen, 0, 0, 1, [
        [0, soft, 0.9],
        [0.25, soft, 0.45],
        [0.6, soft, 0.12],
        [1, soft, 0],
      ]),
    ),
    flare: flare(color),
  };
}

// The specks.

interface Speck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 is the farthest, 1 the nearest. */
  z: number;
  r: number;
  color: number;
  shape: number;
  /** Where it is in its twinkle, and how many it makes a second. */
  phase: number;
  rate: number;
  turn: number;
  spin: number;
  flip: number;
  /** How far through its life a rising speck is, 0 to 1. */
  life: number;
  lifeRate: number;
  /** Its place round the ring, and how far it sits off the ring's line. */
  slot: number;
  band: number;
  /** When it sets off in the entrance, and from where. */
  delay: number;
  fromX: number;
  fromY: number;
}

interface Resting {
  x: number;
  y: number;
  r: number;
  color: number;
  shape: number;
  turn: number;
  age: number;
}

interface Burst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
  age: number;
}

type Scene = BackgroundScene<PowderDriftLook>;

/** The moment the drift is at, in a box of the size it was drawn in. */
interface Moment {
  width: number;
  height: number;
  clock: number;
  introAge: number;
  specks: Speck[];
  pile: Resting[];
  bursts: Burst[];
  ring: Record<"x" | "y" | "engaged" | "bloom" | "turn", number>;
}

export function createPowderDrift(
  canvas: HTMLCanvasElement,
): BackgroundPainter<PowderDriftLook> | undefined {
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  const pen = context;

  let sprites: SpriteSet[] = [];
  let shadow: Sprite | undefined;
  let lines: string[] = [];
  let spritesOf = "";
  let specks: Speck[] = [];
  /** The specks from the farthest to the nearest, the order they are drawn in. */
  let order: Speck[] = [];
  let built = "";
  let arrives = "";
  let [W, H] = [0, 0];
  let clock = 0;
  let random = seeded(99);
  /** Seconds since the entrance began; past its end the specks are where they live. */
  let introAge = Number.POSITIVE_INFINITY;
  let idle = 0;
  /** The parallax offset, following the pointer slowly: -1 to 1 across the box. */
  const lean = { x: 0, y: 0 };
  let ring = { x: 0, y: 0, engaged: 0, bloom: 0, turn: 0 };
  let ringOn: boolean | undefined;
  let held: Speck | undefined;
  let shakeAge = Number.POSITIVE_INFINITY;
  let lastBurst = Number.NEGATIVE_INFINITY;
  let bursts: Burst[] = [];
  // Specks that have come to rest along the bottom edge, oldest first, and the height they make.
  let pile: Resting[] = [];
  let heights: number[] = [];

  /** 1 for the nearest speck to 1 - 0.6 × depth for the farthest: its size, speed and light. */
  const nearness = (z: number, depth: number) => 1 - depth * (1 - z) * 0.6;

  /** Lays out every speck afresh: where it is, its size, colour, turn and twinkle. */
  function build({ settings: look, still }: Scene, count: number) {
    random = seeded(108);
    const bowl = look.motion === "bowl";
    specks = Array.from({ length: count }, (_, i) => {
      const z = bowl ? 1 : random();
      const variety = 1 + look.sizeVariety * (random() * 1.6 - 0.8) * (bowl ? 0.5 : 1);
      const speck: Speck = {
        z,
        r: Math.max(bowl ? 3 : 0.5, look.size * variety * (bowl ? 1 : nearness(z, look.depth))),
        x: random() * W,
        y: random() * H,
        vx: 0,
        vy: 0,
        color: Math.floor((look.colorSpread === "depth" && !bowl ? z : random()) * 2.999),
        shape: Math.floor(random() * 4),
        phase: random() * turn,
        rate: 0.08 + random() * (twinkleFastest - 0.08),
        turn: random() * turn,
        spin: (random() - 0.5) * 1.6,
        flip: random() * turn,
        life: random(),
        lifeRate: 1 / (6 + random() * 6),
        slot: (i / count) * turn + (random() - 0.5) * 0.04,
        band: (random() + random() - 1) * 1.1,
        delay: 0,
        fromX: 0,
        fromY: 0,
      };
      // About a third of the petals are jasmine, the rest marigold.
      if (look.style === "petals") speck.shape = speck.shape === 0 ? 1 : 0;
      return speck;
    });
    order = [...specks].sort((a, b) => a.z - b.z);
    pile = [];
    heights = [];
    bursts = [];
    held = undefined;
    ringOn = undefined;
    // The still frame fills the bowl as it settles.
    if (bowl && !still) fillBowl(look, look.intro === "none");
  }

  /** Where each speck flies in from for the entrance, and when it sets off. */
  function startIntro({ settings: look, still }: Scene) {
    introAge =
      look.intro === "none" || still || look.motion === "bowl" ? Number.POSITIVE_INFINITY : 0;
    const scatter = seeded(7);
    const reach = Math.max(W, H) * 0.75;
    for (const speck of specks) {
      if (look.intro === "sprinkle") {
        // A hand sweeping across the top, throwing powder down and out as it goes.
        const sweep = clamp01(speck.x / W) * 0.8 + scatter() * 0.2;
        speck.delay = sweep * introSpread;
        speck.fromX = W * (0.12 + 0.76 * sweep) + (scatter() - 0.5) * 30;
        speck.fromY = -20 - scatter() * 30;
      } else {
        const angle = scatter() * turn;
        speck.delay = scatter() * introSpread * 0.6;
        speck.fromX = W / 2 + Math.cos(angle) * reach;
        speck.fromY = H / 2 + Math.sin(angle) * reach;
      }
    }
  }

  /** The still frame: the entrance done, the ring formed, the bowl at rest, nothing in the air. */
  function settle({ settings: look }: Scene) {
    introAge = Number.POSITIVE_INFINITY;
    bursts = [];
    pile = [];
    heights = [];
    held = undefined;
    if (look.motion === "gather") {
      ring = { ...ring, x: W / 2, y: H / 2, engaged: 1, bloom: 1 };
      for (const speck of specks) {
        Object.assign(speck, ringPlace(look, speck), { vx: 0, vy: 0 });
      }
    }
    if (look.motion === "bowl") fillBowl(look, true);
    if (look.motion === "rise") {
      specks.forEach((speck, i) => {
        speck.life = 0.15 + ((i * 0.618) % 1) * 0.6;
      });
    }
  }

  function atTop(speck: Speck, wind: number) {
    speck.y = -speck.r * 4 - 10 - random() * 40;
    speck.x = random() * (W + 160) - 80 - wind * 120;
    speck.vy = 0;
  }

  /** Raises (or lowers) the pile's height round a speck by a soft mound as wide as it is. */
  function shapePile({ x, r }: Resting, sign: number) {
    const reach = Math.max(1, Math.ceil((r * 2.5) / pileStep));
    const centre = Math.round(x / pileStep);
    for (let k = -reach; k <= reach; k++) {
      const raised = (heights[centre + k] ?? 0) + sign * r * 0.22 * (1 - Math.abs(k) / (reach + 1));
      heights[centre + k] = Math.min(H * 0.08, Math.max(0, raised));
    }
  }

  const floorAt = (x: number) => H - (heights[Math.round(x / pileStep)] ?? 0);

  /** Lays a fallen speck along the bottom edge, where it rests, then fades. */
  function rest({ x, r, color, shape, turn: angle }: Speck) {
    const resting = { x, y: floorAt(x) - r * 0.4, r, color, shape, turn: angle, age: 0 };
    const oldest = pile.length >= mostPile ? pile.shift() : undefined;
    if (oldest) shapePile(oldest, -1);
    pile.push(resting);
    shapePile(resting, 1);
  }

  /** Where a speck sits on the flower ring: a circle that ripples into petals as it blooms. */
  function ringPlace(look: PowderDriftLook, speck: Speck) {
    const angle = speck.slot + ring.turn;
    const petal = look.petals > 0 ? Math.cos(look.petals * angle) : 0;
    const wobble = 0.03 * Math.sin(clock * 0.8 + speck.phase);
    const reach =
      look.ringRadius *
      (1 + 0.24 * ring.bloom * petal + wobble + speck.band * 0.11 * (1 + ring.bloom * 0.6));
    return { x: ring.x + Math.cos(angle) * reach, y: ring.y + Math.sin(angle) * reach };
  }

  /** Where the ring is and how formed it is: at the pointer, or on its own path when idle. */
  function stepRing(look: PowderDriftLook, pointer: Scene["pointer"], dt: number) {
    const on = pointer.inside || (look.autoMove && idle >= idleSeconds);
    const x = pointer.inside ? pointer.x : W / 2 + W * 0.3 * Math.sin(clock * 0.11);
    const y = pointer.inside ? pointer.y : H / 2 + H * 0.22 * Math.sin(clock * 0.17 + 1);
    if (ringOn === undefined) Object.assign(ring, { x, y });
    if (on) {
      ring.x += (x - ring.x) * (1 - Math.exp(-dt / 0.25));
      ring.y += (y - ring.y) * (1 - Math.exp(-dt / 0.25));
    }
    ring.engaged += ((on ? 1 : 0) - ring.engaged) * (1 - Math.exp(-dt / 0.5));
    ring.bloom += ((on ? 1 : 0) - ring.bloom) * (1 - Math.exp(-dt / 1.4));
    ring.turn += dt * 0.25 * look.speed;
    // Leaving the ring: a gentle push outward, so the specks scatter instead of hanging there.
    if (ringOn && !on) {
      for (const speck of specks) {
        const away = Math.max(1, Math.hypot(speck.x - ring.x, speck.y - ring.y));
        speck.vx += ((speck.x - ring.x) / away) * 45;
        speck.vy += ((speck.y - ring.y) / away) * 45;
      }
    }
    ringOn = on;
  }

  function stepSpecks({ settings: look, pointer }: Scene, dt: number) {
    const { speed, motion } = look;
    const follow = 1 - Math.exp(-dt * 1.5);
    const gather = motion === "gather";
    const push =
      pointer.inside && !gather && (look.pointer === "repel" || look.pointer === "attract")
        ? look.pointerStrength * 900 * dt * (look.pointer === "repel" ? 1 : -1)
        : 0;
    if (gather) stepRing(look, pointer, dt);
    const pull = 4 + 26 * look.ringPull;
    const damping = 1.2 * Math.sqrt(pull);
    for (const speck of specks) {
      const near = nearness(speck.z, look.depth);
      let [vx, vy] = [0, 0];
      if (motion === "fall") {
        const flutter = look.style === "petals" ? 0.75 + 0.5 * Math.abs(Math.cos(speck.flip)) : 1;
        vx = (look.wind * 45 * near + look.sway * Math.cos(clock * 0.9 + speck.phase) * 22) * speed;
        vy = (12 + 30 * look.gravity) * speed * near * flutter;
      } else if (motion === "rise") {
        vx = (look.wind * 30 + look.sway * Math.sin(clock * 1.3 + speck.phase) * 20) * speed;
        vy = -(40 + 90 * speck.rate) * speed * near;
      } else {
        // A slow wandering field: an angle that changes smoothly over the box.
        const angle =
          1.4 *
          (Math.sin(speck.x * 0.0035 + clock * 0.07 + speck.phase * 0.3) +
            Math.sin(speck.y * 0.0042 - clock * 0.05) +
            Math.sin((speck.x + speck.y) * 0.0021 + clock * 0.03));
        vx = Math.cos(angle) * 22 * speed * near;
        vy = Math.sin(angle) * 22 * speed * near;
      }
      let ax = (vx - speck.vx) * follow;
      let ay = (vy - speck.vy) * follow;
      if (gather && ring.engaged > 0.001) {
        const to = ringPlace(look, speck);
        const e = ring.engaged;
        ax = ax * (1 - e) + ((to.x - speck.x) * pull - speck.vx * damping) * dt * e;
        ay = ay * (1 - e) + ((to.y - speck.y) * pull - speck.vy * damping) * dt * e;
      }
      if (push) {
        const dx = speck.x - pointer.x;
        const dy = speck.y - pointer.y;
        const away = Math.hypot(dx, dy);
        if (away < look.pointerRadius && away > 0.5) {
          const force = (push * (1 - away / look.pointerRadius) ** 2) / away;
          ax += dx * force;
          ay += dy * force;
        }
      }
      speck.vx += ax;
      speck.vy += ay;
      speck.x += speck.vx * dt;
      speck.y += speck.vy * dt;
      speck.turn += speck.spin * dt * (0.4 + speed);
      speck.flip += (0.6 + Math.abs(speck.spin)) * dt * (0.3 + speed);
      if (motion === "rise") speck.life += speck.lifeRate * dt * (0.3 + 0.5 * speed);
      wrap(speck, look);
    }
  }

  /** Brings a speck that has left the box back in. */
  function wrap(speck: Speck, { motion, wind, accumulate }: PowderDriftLook) {
    const margin = speck.r * 4 + 12;
    const side = motion === "fall" ? margin + 80 : margin;
    if (motion === "fall") {
      const lands =
        accumulate && speck.x > 0 && speck.x < W && speck.y >= floorAt(speck.x) - speck.r * 0.4;
      if (lands) rest(speck);
      if (lands || speck.y > H + margin) return atTop(speck, wind);
    } else if (motion === "rise") {
      if (speck.y < -margin || speck.life >= 1) {
        Object.assign(speck, { x: random() * W, y: H + margin * random(), vy: 0, life: 0 });
      }
    } else if (speck.y < -margin) speck.y += H + 2 * margin;
    else if (speck.y > H + margin) speck.y -= H + 2 * margin;
    if (speck.x < -side) speck.x += W + 2 * side;
    else if (speck.x > W + side) speck.x -= W + 2 * side;
  }

  // The bowl.

  /** Drops the beads in and lets them come to rest: at once for the still frame or no entrance. */
  function fillBowl(look: PowderDriftLook, atRest: boolean) {
    const fill = seeded(5);
    for (const speck of specks) {
      speck.x = speck.r + fill() * (W - 2 * speck.r);
      speck.y = -fill() * H * (atRest ? 1.2 : 1.6) - speck.r;
    }
    if (atRest) restBowl(look);
  }

  function restBowl(look: PowderDriftLook) {
    shakeAge = Number.POSITIVE_INFINITY;
    for (let step = 0; step < 260; step++) stepBowl(look, undefined, 1 / 60);
    for (const speck of specks) Object.assign(speck, { vx: 0, vy: 0 });
  }

  function stepBowl(look: PowderDriftLook, pointer: Scene["pointer"] | undefined, dt: number) {
    const h = dt / 3;
    const air = Math.exp(-0.3 * h);
    const cell = 2 * specks.reduce((most, speck) => Math.max(most, speck.r), 1);
    const pushing = pointer?.inside && look.pointer !== "none" && !held;
    for (let sub = 0; sub < 3; sub++) {
      const sway =
        shakeAge < shakeSeconds
          ? Math.sin(shakeAge * turn * 4) * 2200 * (1 - shakeAge / shakeSeconds)
          : 0;
      shakeAge += h;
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
          near(speck, (other) => collide(speck, other, look.bounce, pass === 0));
        }
      }
      for (const speck of specks) if (speck !== held) bound(speck, look.bounce);
    }
  }

  function collide(a: Speck, b: Speck, bounce: number, impulse: boolean) {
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
  function bound(speck: Speck, bounce: number) {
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

  function step(scene: Scene, dt: number) {
    const { settings: look, pointer } = scene;
    clock += dt;
    introAge += dt;
    idle = pointer.inside ? 0 : idle + dt;
    const follow = 1 - Math.exp(-dt / 0.4);
    lean.x += ((pointer.inside ? (pointer.x / W) * 2 - 1 : 0) - lean.x) * follow;
    lean.y += ((pointer.inside ? (pointer.y / H) * 2 - 1 : 0) - lean.y) * follow;
    if (look.motion === "bowl") stepBowl(look, pointer, dt);
    else stepSpecks(scene, dt);
    for (const resting of pile) resting.age += dt;
    while (pile[0] && pile[0].age > pileRest + pileFade) {
      shapePile(pile[0], -1);
      pile.shift();
    }
    const drag = Math.exp(-dt * 2.4);
    for (const burst of bursts) {
      burst.age += dt;
      burst.vx *= drag;
      burst.vy *= drag;
      burst.x += burst.vx * dt;
      burst.y += burst.vy * dt;
    }
    bursts = bursts.filter((burst) => burst.age < burstRise + burstHold + burstFade);
  }

  // Drawing.

  /** Places a stamp, turned and squashed when asked. */
  function place(
    sprite: Sprite | undefined,
    x: number,
    y: number,
    r: number,
    alpha: number,
    angle = 0,
    squash = 1,
  ) {
    if (alpha <= 0.003 || !sprite) return;
    const half = r * sprite.extent;
    pen.globalAlpha = Math.min(1, alpha);
    if (angle === 0 && squash === 1) {
      pen.drawImage(sprite.canvas, x - half, y - half, half * 2, half * 2);
      return;
    }
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    pen.scale(squash, 1);
    pen.drawImage(sprite.canvas, -half, -half, half * 2, half * 2);
    pen.restore();
  }

  function drawLinks(look: PowderDriftLook, shown: Shown[]) {
    const used = new Map<Shown, number>();
    const taken = (one: Shown) => used.get(one) ?? 0;
    // One path for each colour and strength, so a frame strokes a dozen paths, not thousands.
    const paths = new Map<string, Path2D>();
    const near = nearby(shown, look.linkDistance);
    let total = 0;
    for (const one of shown) {
      near(one, (other) => {
        if (total >= mostLinks || taken(one) >= linksEach || taken(other) >= linksEach) return;
        const [dx, dy] = [other.x - one.x, other.y - one.y];
        const apart = Math.hypot(dx, dy);
        if (apart >= look.linkDistance || apart < 2) return;
        const strength = (1 - apart / look.linkDistance) ** 1.5 * Math.min(one.alpha, other.alpha);
        if (strength < 0.04) return;
        const key = `${one.speck.color}${Math.min(3, Math.floor(strength * 4))}`;
        const path = paths.get(key) ?? new Path2D();
        paths.set(key, path);
        // A gentle arc, bowing one way or the other, like a line looped round kolam dots.
        const bow = total % 2 ? 0.22 : -0.22;
        path.moveTo(one.x, one.y);
        path.quadraticCurveTo(
          (one.x + other.x) / 2 - dy * bow,
          (one.y + other.y) / 2 + dx * bow,
          other.x,
          other.y,
        );
        used.set(one, taken(one) + 1);
        used.set(other, taken(other) + 1);
        total++;
      });
    }
    pen.lineWidth = Math.max(0.6, Math.min(1.4, look.size * 0.3));
    for (const [key, path] of paths) {
      pen.strokeStyle = lines[Number(key[0])] ?? "";
      pen.globalAlpha = 0.6 * ((Number(key[1]) + 0.5) / 4);
      pen.stroke(path);
    }
  }

  /** The colour a speck takes when the spread follows the pointer, or the ring's own bands. */
  function pointerColor(look: PowderDriftLook, pointer: Scene["pointer"], x: number, y: number) {
    const gather = look.motion === "gather";
    const at = gather ? ring : pointer.inside ? pointer : { x: W / 2, y: H / 2 };
    const apart = Math.hypot(x - at.x, y - at.y);
    const band = gather
      ? (apart / look.ringRadius - 0.86) / 0.28 + 1
      : apart / (look.pointerRadius * 1.2);
    return Math.min(2, Math.max(0, Math.floor(band)));
  }

  /** A speck where it shows this frame: with the entrance and the parallax counted in. */
  interface Shown {
    speck: Speck;
    x: number;
    y: number;
    alpha: number;
    wave: number;
  }

  function show(look: PowderDriftLook, speck: Speck, still: boolean): Shown {
    let { x, y } = speck;
    const { z, phase, rate, delay, fromX, fromY, life } = speck;
    if (look.pointer === "parallax" && !still && look.motion !== "bowl") {
      x += lean.x * 26 * look.pointerStrength * (z - 0.5) * 2;
      y += lean.y * 18 * look.pointerStrength * (z - 0.5) * 2;
    }
    const wave = 0.5 + 0.5 * Math.sin(turn * rate * clock + phase);
    let alpha = look.opacity * (1 - look.depth * (1 - z) * 0.55) * (1 - look.twinkle * 0.75 * wave);
    // A spark kindles over its first fifth, burns steady, then dies away over its last half:
    // seconds each way, so it never flickers.
    if (look.motion === "rise") alpha *= smooth(life * 5) * (1 - smooth(life * 2 - 1));
    const flown = clamp01((introAge - delay) / introFlight);
    if (flown < 1) {
      const across = 1 - (1 - flown) ** 3;
      x = fromX + (x - fromX) * across;
      y = fromY + (y - fromY) * (look.intro === "sprinkle" ? 1 - (1 - flown) ** 2 : across);
      alpha *= clamp01(flown * 3);
    }
    return { speck, x, y, alpha, wave };
  }

  function draw({ settings: look, pointer, ratio, still }: Scene) {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const shown = order.map((speck) => show(look, speck, still));
    const petals = look.style === "petals";

    if (look.links && look.motion !== "bowl") drawLinks(look, shown);

    // The bottom edge's pile, under the falling specks.
    for (const { x, y, r, color, shape, turn: angle, age } of pile) {
      const alpha =
        look.opacity * 0.9 * (1 - clamp01((age - pileRest) / pileFade)) * clamp01(age * 4);
      const main = sprites[color]?.main ?? [];
      place(main[shape % main.length], x, y, r, alpha, petals ? angle : 0, petals ? 0.55 : 1);
    }

    // Beads first lay their shadows, so no shadow falls across a bead in front.
    if (look.style === "beads" && shadow) {
      for (const { x, y, alpha, speck } of shown) {
        pen.globalAlpha = alpha * 0.45;
        pen.drawImage(
          shadow.canvas,
          x - speck.r * 1.05,
          y + speck.r * 0.45,
          speck.r * 2.1,
          speck.r * 0.9,
        );
      }
    }

    for (const { speck, x, y, alpha, wave } of shown) {
      const { r, z, shape } = speck;
      const color =
        look.colorSpread === "pointer" ? pointerColor(look, pointer, x, y) : speck.color;
      const set = sprites[color];
      if (!set) continue;
      if (look.glow > 0) place(set.glow, x, y, r * (3 + 4 * look.glow), alpha * look.glow * 0.5);
      const blur = look.style === "beads" || petals ? 0 : clamp01((z - 0.82) / 0.18) * look.depth;
      if (blur > 0.02) {
        place(set.near, x, y, r * (1 + 1.8 * blur), alpha * (0.35 + 0.4 * (1 - blur)));
        if (blur > 0.7) continue;
      }
      const left = alpha * (1 - blur);
      const squash = petals ? 0.25 + 0.75 * Math.abs(Math.cos(speck.flip)) : 1;
      place(set.main[shape % set.main.length], x, y, r, left, petals ? speck.turn : 0, squash);
      if (look.style === "stars" && r > 1.1) {
        const bright = 1 - look.twinkle * 0.6 * wave;
        place(set.flare, x, y, r * (3 + 3 * bright) * (0.7 + look.glow * 0.6), left * 0.8 * bright);
      }
    }

    // A click's burst, brightening slowly then fading, never a flash.
    for (const { x, y, r, color, age } of bursts) {
      const alpha =
        look.opacity *
        0.9 *
        smooth(age / burstRise) *
        (1 - smooth((age - burstRise - burstHold) / burstFade));
      const set = sprites[color];
      place(set?.glow, x, y, r * 4, alpha * 0.35);
      place(petals ? set?.glow : set?.main[0], x, y, r * (petals ? 1.6 : 1), alpha);
    }
    pen.globalAlpha = 1;
  }

  const count = ({ settings: look, coarse }: Scene) =>
    Math.round(
      Math.max(
        1,
        Math.min(look.motion === "bowl" ? mostBeads : mostSpecks, look.count / (coarse ? 2 : 1)),
      ),
    );

  return {
    colors: ({ color1, color2, color3 }) => [color1, color2, color3].map(tokenColor),
    tints: ({ colors }, { style }) =>
      colors.flatMap((color) =>
        style === "petals"
          ? [mixRgb(color, black, 0.3), white]
          : style === "stars"
            ? [mixRgb(color, white, 0.5)]
            : style === "beads"
              ? [white, black, mixRgb(color, black, 0.45)]
              : [],
      ),
    prepare(scene) {
      const { settings: look, palette, width, height, still } = scene;
      const drawn = JSON.stringify([look.style, palette]);
      if (drawn !== spritesOf) {
        spritesOf = drawn;
        sprites = palette.colors.map((color) => spriteSet(look.style, color, palette.ground));
        shadow ??= stamp(1, (one) => softDisc(one, 0, 0, 1, black, 0.5, 0.2));
        lines = palette.colors.map((color) => ink(color));
      }
      const [wider, taller] = [width / (W || width), height / (H || height)];
      [W, H] = [width, height];
      const layout = JSON.stringify([
        count(scene),
        look.style,
        look.motion,
        look.size,
        look.sizeVariety,
        look.depth,
        look.colorSpread,
      ]);
      const entrance = [look.intro, look.motion, look.style].join();
      if (layout !== built) build(scene, count(scene));
      else if (wider !== 1 || taller !== 1) fitTo(look, wider, taller);
      if (entrance !== arrives) startIntro(scene);
      built = layout;
      arrives = entrance;
      if (still) settle(scene);
    },
    advance(seconds, scene) {
      // Small steps, so any stretch of time moves the specks the way the screen does.
      const steps = Math.ceil(seconds * 30 - 1e-6);
      for (let i = 0; i < steps; i++) step(scene, seconds / steps);
    },
    draw,
    press(x, y, { settings: look }) {
      if (look.motion === "bowl") {
        const reach = (speck: Speck) => Math.hypot(speck.x - x, speck.y - y) - speck.r;
        held = specks.reduce((best, speck) => (reach(speck) < reach(best) ? speck : best));
        if (reach(held) >= 14) held = undefined;
        return held !== undefined;
      }
      if (look.clickBurst && clock - lastBurst >= burstGap) {
        lastBurst = clock;
        const pick = seeded(Math.floor(clock * 1000) + 3);
        const lobes = Math.max(5, look.petals || 8);
        for (let i = 0; i < burstSpecks; i++) {
          const angle = (i / burstSpecks) * turn + (pick() - 0.5) * 0.1;
          // Faster along each lobe's middle, so the burst opens as a flower.
          const speed =
            (70 + 150 * Math.abs(Math.cos((lobes * angle) / 2))) * (0.75 + pick() * 0.5);
          bursts.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: Math.max(1, look.size * (look.style === "beads" ? 0.4 : 0.8)) * (0.7 + pick() * 0.6),
            color: Math.floor(pick() * 3),
            age: 0,
          });
        }
      }
      return false;
    },
    letGo({ pointer }) {
      if (held) {
        const scale = Math.min(1, 2400 / Math.max(1, Math.hypot(pointer.vx, pointer.vy)));
        Object.assign(held, { vx: pointer.vx * scale, vy: pointer.vy * scale });
      }
      held = undefined;
    },
    act(_shake, { settings: look }) {
      shakeAge = 0;
      const kick = seeded(Math.floor(clock * 977) + 1);
      for (const speck of specks) {
        speck.vy -= (350 + kick() * 550) * Math.max(0.4, look.gravity);
        speck.vx += (kick() - 0.5) * 300;
      }
    },
    save: (): Moment =>
      structuredClone({ width: W, height: H, clock, introAge, specks, pile, bursts, ring }),
    restore(saved, scene) {
      const moment = structuredClone(saved) as Moment;
      ({ clock, introAge, specks, pile, bursts, ring } = moment);
      order = [...specks].sort((a, b) => a.z - b.z);
      ringOn = ring.engaged > 0.5;
      const [wider, taller] = [W / moment.width, H / moment.height];
      if (wider !== 1 || taller !== 1) {
        fitTo(scene.settings, wider, taller);
        if (scene.settings.motion === "bowl") restBowl(scene.settings);
      }
    },
    release() {
      // Gives the stamps' memory back at once.
      for (const { main, near, glow, flare: cross } of sprites) {
        for (const sprite of [...main, near, glow, cross]) sprite.canvas.width = 0;
      }
    },
  };

  /** Moves the specks to fit a box that has changed size. */
  function fitTo(look: PowderDriftLook, wider: number, taller: number) {
    for (const one of [...specks, ...bursts, ring]) {
      one.x *= wider;
      one.y *= look.motion === "bowl" ? 1 : taller;
    }
    const resting = pile.map((one) => ({ ...one, x: one.x * wider }));
    pile = [];
    heights = [];
    for (const one of resting) {
      pile.push({ ...one, y: floorAt(one.x) - one.r * 0.4 });
      shapePile(one, 1);
    }
  }
}

/**
 * A quick way to find what is near: sorts `all` into cells and returns a function that calls
 * `each` once for every pair, with the other one of it. A pair is met from its first member only.
 */
function nearby<T extends { x: number; y: number }>(all: readonly T[], cell: number) {
  const cells = new Map<number, { one: T; index: number }[]>();
  const places = new Map<T, number>();
  const key = (x: number, y: number) => Math.floor(x / cell) * 4096 + Math.floor(y / cell);
  all.forEach((one, index) => {
    places.set(one, index);
    const at = key(one.x, one.y);
    const list = cells.get(at);
    if (list) list.push({ one, index });
    else cells.set(at, [{ one, index }]);
  });
  return (one: T, each: (other: T) => void) => {
    const own = places.get(one) ?? 0;
    for (let across = -1; across <= 1; across++) {
      for (let down = -1; down <= 1; down++) {
        const list = cells.get(key(one.x + across * cell, one.y + down * cell));
        for (const other of list ?? []) if (other.index > own) each(other.one);
      }
    }
  };
}
