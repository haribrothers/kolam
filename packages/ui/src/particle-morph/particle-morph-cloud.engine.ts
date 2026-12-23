// The particles' movement: every one has a way of its own from where it is to its next place, and a
// spring that lets it be pushed off that way and brings it back. No drawing here, so it can be
// checked on its own. Lengths are px from the middle of the stage, y going down.
import { type Places, seeded } from "./particle-morph-sample.engine";

export type Arrival = "gather" | "powder" | "swirl" | "sweep" | "none" | "morph";

export interface CloudSettings {
  /** Seconds each one travels, and the most one waits before it sets off. */
  duration: number;
  stagger: number;
  repelRadius: number;
  repel: number;
  drift: number;
  depth: number;
  blend: "motion" | "across";
  /** The stiffness and the damping of the spring. */
  spring: readonly [number, number];
}

export interface Cloud {
  readonly count: number;
  /** x y and angle per particle, as they are now. */
  readonly place: Float32Array;
  /** Its size as a share of a full one, how much of the highlight it has, and how solid it is. */
  readonly look: Float32Array;
  /** Where the moving line of a sweep is, 0 to 1 across the stage, or undefined. */
  readonly line: number | undefined;
  /** Sends them to new places. `box` is the stage's width and height. */
  aim(places: Places, how: Arrival, box: readonly [number, number]): void;
  /** The same places at another size: they stay where they are in the shape. */
  resize(places: Places): void;
  /** Pushes everything away from a point. */
  burst(x: number, y: number, power: number): void;
  /** Moves them on. Returns true while there is further to go, whatever the drift. */
  step(seconds: number, pointer: { x: number; y: number } | undefined): boolean;
}

/** Every sixth one is in the highlight colour, so both colours always show. */
export const everySixth = (i: number) => (Math.imul(i, 2654435761) >>> 0) % 6 === 0;

const tau = Math.PI * 2;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Off gently and in very gently: they arrive slowly enough to land exactly. */
const glide = (t: number) => (t < 0.4 ? 3.2 * t * t * t * 1.3 : 1 - (1 - t) ** 3 * landing);
const landing = (1 - 3.2 * 0.4 ** 3 * 1.3) / 0.6 ** 3;

export function createCloud(count: number, read: () => CloudSettings): Cloud {
  const random = seeded(11);
  const list = () => new Float32Array(count);
  const [fromX, fromY, toX, toY] = [list(), list(), list(), list()];
  // The two points that bend its way, and the wait and the time of its travel.
  const [bendX, bendY, awayX, awayY] = [list(), list(), list(), list()];
  const [wait, lasts] = [list(), list()];
  const [fromTurn, toTurn] = [list(), list()];
  const [fromShown, toShown] = [list(), list()];
  // How far it is pushed off its way, how fast, and how warm the push has made it.
  const [offX, offY, speedX, speedY, heat] = [list(), list(), list(), list(), list()];
  const phase = Float32Array.from({ length: count }, () => random());
  const own = Float32Array.from({ length: count }, () => random());
  const layer = Float32Array.from({ length: count }, () => random() * 2 - 1);
  const place = new Float32Array(count * 3);
  const look = new Float32Array(count * 3);
  const base = new Float32Array(count * 2);
  let [arrival, age, clock, wide, ends]: [Arrival, number, number, number, number] = [
    "none",
    0,
    0,
    1,
    0,
  ];
  const at = (from: ArrayLike<number>, i: number) => from[i] ?? 0;
  /** Which place each particle takes, so neighbours travel together. */
  const share = (n: number, i: number) => Math.min(n - 1, Math.floor((i * n) / count));

  const land = (places: Places) => {
    const n = places.length / 3;
    // From one side to the other with a little disorder: streams keep together but never in ranks.
    const order = Array.from({ length: n }, (_, i) => i);
    let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (let i = 0; i < n; i += 1) {
      low = Math.min(low, at(places, i * 3));
      high = Math.max(high, at(places, i * 3));
    }
    const mixed = seeded(3);
    const rank = order.map((i) => at(places, i * 3) + (mixed() - 0.5) * (high - low) * 0.16);
    order.sort((a, b) => at(rank, a) - at(rank, b));
    let last = -1;
    for (let i = 0; i < count; i += 1) {
      const n_ = n ? share(n, i) : 0;
      const target = (order[n_] ?? 0) * 3;
      toX[i] = at(places, target);
      toY[i] = at(places, target + 1);
      toTurn[i] = at(places, target + 2);
      // Where there are fewer places than particles, one shows in each and the rest hide behind it.
      toShown[i] = n && n_ !== last ? 1 : 0;
      last = n_;
    }
  };

  const cloud: Cloud = {
    count,
    place,
    look,
    get line() {
      const { duration, stagger } = read();
      const t = age / Math.max(0.01, duration + stagger);
      return arrival === "sweep" && t < 1 ? smooth(t) * 1.16 - 0.08 : undefined;
    },
    aim(places, how, box) {
      const { duration, stagger } = read();
      [arrival, age, wide] = [how, 0, box[0]];
      const [halfWide, halfTall] = [box[0] / 2, box[1] / 2];
      if (how === "morph")
        for (let i = 0; i < count; i += 1) {
          fromX[i] = at(base, i * 2);
          fromY[i] = at(base, i * 2 + 1);
          fromTurn[i] = at(place, i * 3 + 2);
          fromShown[i] = at(look, i * 3 + 2);
        }
      land(places);
      ends = 0;
      // Powder piles up from its lowest place, whichever that is.
      const ground = toY.reduce((most, y) => Math.max(most, y), Number.NEGATIVE_INFINITY);
      for (let i = 0; i < count; i += 1) {
        const [x, y] = [at(toX, i), at(toY, i)];
        const [r, p] = [at(own, i), at(phase, i)];
        wait[i] = r * stagger;
        lasts[i] = duration * (0.82 + 0.18 * p);
        if (how !== "morph") {
          offX[i] = offY[i] = speedX[i] = speedY[i] = heat[i] = 0;
          fromShown[i] = how === "none" ? at(toShown, i) : 0;
          fromTurn[i] = at(toTurn, i) + (r - 0.5) * 5;
        }
        if (how === "none") {
          [fromX[i], fromY[i], wait[i], lasts[i]] = [x, y, 0, 0];
        } else if (how === "gather" || how === "swirl") {
          // A round cloud, thickest in its middle, wider than the shape it becomes.
          const angle = p * tau;
          const far = (0.35 + 0.65 * Math.sqrt(r)) * (how === "swirl" ? 1.15 : 1);
          fromX[i] = Math.cos(angle) * far * Math.min(halfWide, halfTall * 1.5);
          fromY[i] = Math.sin(angle) * far * halfTall;
          wait[i] = at(own, (i * 7) % count) * stagger;
        } else if (how === "powder") {
          // It falls from above and piles up from the ground, as powder let go by a hand does.
          fromX[i] = x + (p - 0.5) * 34;
          fromY[i] = -halfTall - 8 - p * halfTall * 0.25;
          wait[i] = ((ground - y) / halfTall) * stagger * 0.8 + r * stagger * 0.5;
          lasts[i] = duration * (0.7 + 0.3 * p);
        } else if (how === "sweep") {
          fromX[i] = x + 14 + r * 34;
          fromY[i] = y + (p - 0.5) * 30;
          // The time the line takes to come to it: the way round `smooth`, close enough.
          const share = clamp((x / box[0] + 0.5 + 0.08) / 1.16);
          const when = 0.5 - Math.sin(Math.asin(1 - 2 * share) / 3);
          wait[i] = when * (duration + stagger);
          lasts[i] = Math.min(0.5, duration * 0.4);
        }
        const [dx, dy] = [x - at(fromX, i), y - at(fromY, i)];
        const far = Math.hypot(dx, dy);
        // Neighbours bend the same way, and each a little on its own.
        const field = Math.sin(
          at(fromX, i) * 0.013 + at(fromY, i) * 0.017 + (how === "morph" ? 1 : 0),
        );
        const bend = how === "powder" ? 0.02 : field * 0.26 + (r - 0.5) * 0.3;
        bendX[i] = at(fromX, i) + dx * 0.25 - dy * bend;
        bendY[i] = at(fromY, i) + dy * 0.25 + dx * bend;
        awayX[i] = at(fromX, i) + dx * 0.72 - dy * bend * 0.7;
        awayY[i] = at(fromY, i) + dy * 0.72 + dx * bend * 0.7;
        if (how === "morph" && far < 1) lasts[i] = 0;
        ends = Math.max(ends, at(wait, i) + at(lasts, i));
      }
    },
    resize(places) {
      land(places);
      if (age < ends) return;
      for (let i = 0; i < count; i += 1) {
        [fromX[i], fromY[i]] = [at(toX, i), at(toY, i)];
        [bendX[i], bendY[i], awayX[i], awayY[i]] = [at(toX, i), at(toY, i), at(toX, i), at(toY, i)];
      }
    },
    burst(x, y, power) {
      for (let i = 0; i < count; i += 1) {
        const [dx, dy] = [at(base, i * 2) - x, at(base, i * 2 + 1) - y];
        const far = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx) + (at(phase, i) - 0.5) * 0.9;
        const force = power * (260 + 900 * Math.exp(-far / 130)) * (0.45 + 1.1 * at(own, i));
        speedX[i] = at(speedX, i) + Math.cos(angle) * force;
        speedY[i] = at(speedY, i) + Math.sin(angle) * force;
      }
    },
    step(seconds, pointer) {
      const { repelRadius, repel, drift, depth, blend, spring } = read();
      age += seconds;
      clock += seconds;
      let moving = age < ends;
      const [stiff, damp] = spring;
      const steps = Math.max(1, Math.ceil(seconds * 120));
      const dt = seconds / steps;
      const push = (repel / 100) * repelRadius * 0.62;
      const cool = Math.exp(-seconds * 3.2);
      for (let i = 0; i < count; i += 1) {
        const time = at(lasts, i);
        const t = time > 0 ? clamp((age - at(wait, i)) / time) : age >= at(wait, i) ? 1 : 0;
        let [x, y] = [at(toX, i), at(toY, i)];
        let away = 0;
        if (t < 1) {
          const [fx, fy] = [at(fromX, i), at(fromY, i)];
          away = Math.sin(Math.PI * t);
          if (arrival === "powder") {
            // Faster and faster, then one small hop where it lands.
            const down = t / 0.84;
            const hop = (t - 0.84) / 0.16;
            const e = down < 1 ? down * (0.3 + 0.7 * down) : 1;
            x =
              fx +
              (x - fx) * smooth(clamp(down)) +
              Math.sin(t * 9 + at(phase, i) * tau) * 5 * (1 - e);
            y = fy + (y - fy) * e - (hop > 0 ? 4 * hop * (1 - hop) * 9 * at(own, i) : 0);
          } else if (arrival === "swirl") {
            // Round the middle and inward at once.
            const e = 1 - (1 - t) ** 3;
            const left = 1 - e;
            const [far, turn] = [Math.hypot(x, y), Math.atan2(y, x)];
            const wider = Math.hypot(fx, fy);
            const angle = turn + left * (2.6 + at(own, i) * 1.4);
            const now = far + (wider - far) * left;
            x = Math.cos(angle) * now;
            y = Math.sin(angle) * now;
          } else {
            const e = arrival === "morph" ? glide(t) : 1 - (1 - t) ** 3;
            const l = 1 - e;
            const [a, b, c, d] = [l * l * l, 3 * l * l * e, 3 * l * e * e, e * e * e];
            x = a * fx + b * at(bendX, i) + c * at(awayX, i) + d * x;
            y = a * fy + b * at(bendY, i) + c * at(awayY, i) + d * y;
          }
        }
        base[i * 2] = x;
        base[i * 2 + 1] = y;

        // The pointer parts them: the nearer, the further, and they never pass one another.
        let [goalX, goalY, warm] = [0, 0, 0];
        if (pointer && push > 0) {
          const [dx, dy] = [x - pointer.x, y - pointer.y];
          const far = Math.hypot(dx, dy);
          if (far < repelRadius) {
            const near = 1 - far / repelRadius;
            const by = (push * near ** 1.5) / (far || 1);
            [goalX, goalY] = [dx * by, dy * by];
            warm = Math.min(1, near * 2.4);
          }
        }
        let [ox, oy, vx, vy] = [at(offX, i), at(offY, i), at(speedX, i), at(speedY, i)];
        if (ox || oy || vx || vy || goalX || goalY) {
          // Each on a spring a little of its own, so they come back as a crowd and not as a sheet.
          const pull = stiff * (0.7 + 0.6 * at(own, i));
          for (let n = 0; n < steps; n += 1) {
            vx += (pull * (goalX - ox) - damp * vx) * dt;
            vy += (pull * (goalY - oy) - damp * vy) * dt;
            ox += vx * dt;
            oy += vy * dt;
          }
          if (Math.abs(vx) + Math.abs(vy) < 0.4 && Math.hypot(goalX - ox, goalY - oy) < 0.05)
            [ox, oy, vx, vy] = [goalX, goalY, 0, 0];
          else moving = true;
          [offX[i], offY[i], speedX[i], speedY[i]] = [ox, oy, vx, vy];
        }
        const hot = Math.max(warm, Math.min(1, Math.hypot(vx, vy) / 420), at(heat, i) * cool);
        heat[i] = hot < 0.004 ? 0 : hot;
        if (heat[i] && hot !== warm) moving = true;

        // At rest it wanders on a small closed way of its own, never further than `drift`.
        const [p, r] = [at(phase, i) * tau, at(own, i)];
        const wander = drift * 0.7 * (0.5 + 0.5 * r);
        const turn = clock * (0.5 + r * 0.7) + p;
        const near = 1 + at(layer, i) * depth * 0.5 + away * depth * (0.4 + r);
        const v = i * 3;
        place[v] = x + ox + Math.cos(turn) * wander;
        place[v + 1] = y + oy + Math.sin(turn * 1.31) * wander;
        place[v + 2] =
          at(fromTurn, i) + (at(toTurn, i) - at(fromTurn, i)) * smooth(t) + (ox + oy) * 0.01;
        look[v] = near;
        const still =
          blend === "across" ? smooth(clamp(x / (wide * 0.6) + 0.5)) : everySixth(i) ? 1 : 0;
        look[v + 1] = Math.max(still, at(heat, i), arrival === "none" ? 0 : away * 0.85);
        // They come out of nothing at the start of their way, and those with no place go at its end.
        look[v + 2] = at(fromShown, i) + (at(toShown, i) - at(fromShown, i)) * clamp(t * 3.2);
      }
      return moving;
    },
  };
  return cloud;
}
