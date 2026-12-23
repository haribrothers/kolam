// The badge and its strap as a small chain of springs. The strap is a row of light points held at
// even distances; the badge is one heavy point hung from the last of them, which also turns about
// its own upright. Lengths are in stage heights, y goes up and z comes toward the viewer. No
// drawing and no page here, so the movement can be checked on its own.

export interface StrapSettings {
  /** The strap's length, and how far below its clip the badge's middle hangs. */
  length: number;
  hang: number;
  /** How hard it falls: 1 is a badge at arm's length. */
  gravity: number;
  /** How soon it settles, how much the strap gives, and the air that moves it: 0 to 1 each. */
  damping: number;
  stretch: number;
  breeze: number;
}

/** Where a hand holds the badge's middle to. */
export interface Hold {
  x: number;
  y: number;
  z: number;
}

export interface Strap {
  /** x y z per point, from the fixed end to the clip. */
  readonly points: Float64Array;
  /** The badge's middle. */
  readonly badge: Readonly<{ x: number; y: number; z: number }>;
  /** The badge's turn about its upright, in radians, and how much the strap twists with it. */
  readonly turn: number;
  readonly twist: number;
  /** How far the badge leans sideways, and how far its foot swings toward the viewer. */
  readonly lean: number;
  readonly pitch: number;
  /** Which side it faces the viewer with, in half turns. */
  readonly side: number;
  /** Moves it on. Returns true while it has further to go. */
  step(seconds: number): boolean;
  /** Follows a hand to a place, or lets go with the speed it has. */
  hold(to: Hold | undefined): void;
  /** Pushes the badge, in stage heights a second, and turns it, in radians a second. */
  push(x: number, y?: number, z?: number, spin?: number): void;
  /** Turns it over. */
  flip(): void;
  /** Lifts it above the stage, to drop in from there. */
  raise(sideways: number): void;
  /** Hangs still at once. */
  rest(): void;
}

/** Pieces of strap between the fixed end and the clip. */
export const strapPieces = 12;
/** Steps a second: short enough that a stiff strap never shakes. */
const rate = 240;
/** Stage heights a second, each second. */
const fall = 7;
/** How much of a push against the strap each end gives way: the badge is far heavier. */
const [light, heavy] = [1, 0.06];
/** The most a hand can throw it with, in stage heights a second. */
const mostThrow = 2.6;
/** The badge's middle turns back before it rises past this, so a throw never leaves the stage. */
const ceiling = -0.42;

export function createStrap(read: () => StrapSettings): Strap {
  const count = strapPieces + 1;
  /** The strap's points, then the badge's middle. */
  const now = new Float64Array((count + 1) * 3);
  const was = new Float64Array((count + 1) * 3);
  const badge = count * 3;
  const get = (list: Float64Array, i: number) => list[i] ?? 0;
  let [turn, spin, twist, side] = [0, 0, 0, 0];
  let hand: Hold | undefined;
  let [left, clock, quiet] = [0, 0, 0];
  /** It has dropped in: until then it may be above the stage. */
  let entered = true;

  const rest = () => {
    const { length, hang } = read();
    now.fill(0);
    for (let i = 0; i < count; i += 1) now[i * 3 + 1] = (-length * i) / strapPieces;
    now[badge + 1] = -length - hang;
    was.set(now);
    [turn, spin, twist] = [side * Math.PI, 0, 0];
  };

  /** Draws two points toward a distance apart. `share` is how much of the way, 1 all of it. */
  const pull = (a: number, b: number, far: number, share: number, wa: number, wb: number) => {
    let [dx, dy, dz] = [0, 1, 2].map((k) => get(now, b + k) - get(now, a + k)) as [
      number,
      number,
      number,
    ];
    const apart = Math.hypot(dx, dy, dz);
    if (apart < 1e-9) [dx, dy, dz] = [0, -1e-6, 0];
    const by = ((apart - far) / (apart || 1e-6) / (wa + wb)) * share;
    now[a] = get(now, a) + dx * by * wa;
    now[a + 1] = get(now, a + 1) + dy * by * wa;
    now[a + 2] = get(now, a + 2) + dz * by * wa;
    now[b] = get(now, b) - dx * by * wb;
    now[b + 1] = get(now, b + 1) - dy * by * wb;
    now[b + 2] = get(now, b + 2) - dz * by * wb;
  };

  const tick = () => {
    const dt = 1 / rate;
    const { length, hang, gravity, damping, stretch, breeze } = read();
    clock += dt;
    // A strap that was drawn out flings the badge up, but a stiff one no more than a hand would.
    const up = (1.4 + stretch) / rate;
    if (!hand && get(now, badge + 1) - get(was, badge + 1) > up)
      was[badge + 1] = get(now, badge + 1) - up;
    // Air: the strap is slowed far more than the badge, as cloth is.
    const slow = Math.exp(-(0.12 + damping * 2.6) * dt);
    const cloth = Math.exp(-(2.5 + damping * 5) * dt);
    const drop = fall * gravity * dt * dt;
    // Two slow waves that never line up, so the breeze has no beat.
    const wind =
      breeze * (Math.sin(clock * 0.83) + 0.6 * Math.sin(clock * 1.31 + 1.7)) * 0.11 * dt * dt;
    for (let i = 3; i < now.length; i += 1) {
      const axis = i % 3;
      const speed = (get(now, i) - get(was, i)) * (i < badge ? cloth : slow);
      was[i] = get(now, i);
      now[i] = get(now, i) + speed - (axis === 1 ? drop : 0) + (axis === 0 ? wind : 0);
      if (axis === 2) now[i] = get(now, i) + wind * 0.45 * Math.cos(clock * 0.47);
    }
    if (hand) {
      // The hand is firm but not a vice, so a strap at its full stretch can hold it back.
      const place = [hand.x, hand.y, hand.z];
      for (let k = 0; k < 3; k += 1)
        now[badge + k] = get(now, badge + k) + ((place[k] ?? 0) - get(now, badge + k)) * 0.05;
      // A hand holds the badge upright, also where the strap is slack and would let it tip over.
      now[badge - 3] = get(now, badge - 3) + (get(now, badge) - get(now, badge - 3)) * 0.05;
      now[badge - 2] =
        get(now, badge - 2) + (get(now, badge + 1) + hang - get(now, badge - 2)) * 0.05;
    }
    // Near the top of the stage the air grows thick, and it slows as if at the top of an arc.
    const high = get(now, badge + 1) - Math.max(ceiling, -length * 0.9);
    if (high > 0 && entered) {
      const speed = get(now, badge + 1) - get(was, badge + 1);
      if (speed > 0) now[badge + 1] = get(now, badge + 1) - speed * Math.min(1, high * 3);
    } else if (high < 0) entered = true;
    const each = length / strapPieces;
    // Only a hand draws the strap out; under the badge's own weight it gives a hair.
    const hold = (1 - stretch) ** 2;
    for (let round = 0; round < 14; round += 1) {
      for (let i = 0; i < strapPieces; i += 1) {
        // A cloth strap pulls when it is drawn out and only folds when it is pushed together.
        const [a, b] = [i * 3, i * 3 + 3];
        const apart = Math.hypot(
          get(now, b) - get(now, a),
          get(now, b + 1) - get(now, a + 1),
          get(now, b + 2) - get(now, a + 2),
        );
        const slack = apart < each;
        // Pushed together it bows toward the viewer, so it never folds back flat along itself.
        if (slack && i < strapPieces - 1) now[b + 2] = get(now, b + 2) + (each - apart) * 0.02;
        const far = Math.max(0, apart / each - 1);
        // Past its give it stiffens quickly, as webbing does.
        const share = slack
          ? 0.25
          : hand
            ? Math.min(1, 0.03 + hold * 0.75 + far * (0.35 + hold))
            : 1;
        pull(a, b, each, share, i === 0 ? 0 : light, light);
      }
      pull((count - 1) * 3, badge, hang, 1, light, heavy);
    }
    // It resists a sharp fold: each point is drawn a little toward the middle of its neighbours.
    for (let i = 1; i < strapPieces; i += 1)
      for (let k = 0; k < 3; k += 1) {
        const at = i * 3 + k;
        now[at] = get(now, at) + ((get(now, at - 3) + get(now, at + 3)) / 2 - get(now, at)) * 0.06;
      }

    // The turn has a spring of its own. Moving sideways through the air sets it going.
    const across = (get(now, badge) - get(was, badge)) / dt;
    const facing = side * Math.PI;
    const wander = breeze * 0.16 * Math.sin(clock * 0.61 + 0.6);
    spin += ((facing + wander - turn) * 26 - spin * (3 + damping * 6) + across * 5.5) * dt;
    turn += spin * dt;
    twist += (Math.sin(turn) * 0.55 + spin * 0.05 - twist) * (1 - Math.exp(-dt * 14));
  };

  const angles = () => {
    const clip = badge - 3;
    const [x, y, z] = [0, 1, 2].map((k) => get(now, clip + k) - get(now, badge + k)) as [
      number,
      number,
      number,
    ];
    return { lean: Math.atan2(-x, y), pitch: Math.atan2(z, Math.hypot(x, y)) };
  };

  rest();
  return {
    points: now.subarray(0, count * 3),
    badge: {
      get x() {
        return get(now, badge);
      },
      get y() {
        return get(now, badge + 1);
      },
      get z() {
        return get(now, badge + 2);
      },
    },
    get turn() {
      return turn;
    },
    get twist() {
      return twist;
    },
    get lean() {
      return angles().lean;
    },
    get pitch() {
      return angles().pitch;
    },
    get side() {
      return side;
    },
    step(seconds) {
      left += Math.min(0.05, Math.max(0, seconds));
      while (left >= 1 / rate) {
        tick();
        left -= 1 / rate;
      }
      let fastest = Math.abs(spin) / rate / 4 + Math.abs(side * Math.PI - turn) / 40;
      for (let i = 3; i < now.length; i += 1)
        fastest = Math.max(fastest, Math.abs(get(now, i) - get(was, i)));
      // It is at rest when nothing has moved a fifth of a pixel in a third of a second.
      quiet = fastest * rate < 0.0012 ? quiet + seconds : 0;
      return hand !== undefined || read().breeze > 0 || quiet < 0.35;
    },
    hold(to) {
      if (hand && !to) {
        const speed = Math.hypot(
          ...[0, 1, 2].map((k) => (get(now, badge + k) - get(was, badge + k)) * rate),
        );
        const kept = Math.min(1, mostThrow / (speed || 1));
        for (let k = 0; k < 3; k += 1)
          was[badge + k] = get(now, badge + k) - (get(now, badge + k) - get(was, badge + k)) * kept;
      }
      hand = to;
      quiet = 0;
    },
    push(x, y = 0, z = 0, spun = 0) {
      [x, y, z].forEach((speed, k) => {
        was[badge + k] = get(was, badge + k) - speed / rate;
      });
      spin += spun;
      quiet = 0;
    },
    flip() {
      side += 1;
      spin += 4;
      quiet = 0;
    },
    raise(sideways) {
      const { length, hang } = read();
      rest();
      // Gathered up above the stage and a little to one side, the badge still upright.
      const high = (length + hang) * 1.25;
      for (let i = 1; i <= count; i += 1) {
        const share = Math.min(1, i / strapPieces);
        now[i * 3] = sideways * share + Math.sin(share * 9) * 0.03 * (1 - share);
        now[i * 3 + 1] = get(now, i * 3 + 1) + high * share;
        now[i * 3 + 2] = -0.05 * share;
      }
      was.set(now);
      entered = false;
      turn = side * Math.PI + 0.9 * Math.sign(sideways || 1);
      quiet = 0;
    },
    rest,
  };
}
