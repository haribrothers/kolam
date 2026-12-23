// A kolam as one closed line for a ribbon to follow: evenly spaced points, the dots it goes round,
// and every place it crosses itself. At each crossing one strand is over and the other under, and
// along the line they take turns, which is how a real plait holds together.
import {
  designMirrors,
  drawLoops,
  type Kolam,
  kolamRandom,
  layLattice,
  makeKolam,
  pointOn,
  squareLattice,
} from "../../lib/kolam-lines/kolam-lines";

export type KolamPattern3D = "sikku" | "lotus" | "wave";

/** One pass of the line through a crossing: how far along it is, and whether it is on top. */
export interface Pass {
  at: number;
  over: boolean;
}

export interface KolamLine {
  /** x y per point, evenly spaced along the line. The last joins the first. */
  points: Float64Array;
  /** Between two points. */
  step: number;
  /** x y per dot. */
  dots: Float64Array;
  /** Every pass through a crossing, in order along the line. `at` is in points. */
  passes: Pass[];
  /** Half its width and half its height. The middle is 0 and the longer half is 1. */
  reach: readonly [number, number];
  /** The gap between two neighbouring dots, which the ribbon's width goes by. */
  pitch: number;
  /** The radius of its tightest turn, which a band has to fit round. */
  tight: number;
}

/** Points along a closed line, `count` of them at even distances. */
function even(raw: readonly number[], count: number): Float64Array {
  const total = raw.length / 2;
  const at = new Float64Array(total + 1);
  const x = (i: number) => raw[(i % total) * 2] ?? 0;
  const y = (i: number) => raw[(i % total) * 2 + 1] ?? 0;
  for (let i = 0; i < total; i += 1)
    at[i + 1] = (at[i] ?? 0) + Math.hypot(x(i + 1) - x(i), y(i + 1) - y(i));
  const length = at[total] ?? 0;
  const points = new Float64Array(count * 2);
  let i = 0;
  for (let n = 0; n < count; n += 1) {
    const goal = (n / count) * length;
    while (i < total - 1 && (at[i + 1] ?? 0) <= goal) i += 1;
    const from = at[i] ?? 0;
    const share = (goal - from) / ((at[i + 1] ?? 0) - from || 1);
    points[n * 2] = x(i) + (x(i + 1) - x(i)) * share;
    points[n * 2 + 1] = y(i) + (y(i + 1) - y(i)) * share;
  }
  return points;
}

/** The line with its sharpest corners eased, so a wide ribbon can turn them. */
function eased(points: Float64Array, rounds: number): Float64Array {
  const count = points.length;
  let now = points;
  for (let round = 0; round < rounds; round += 1) {
    const next = new Float64Array(count);
    for (let i = 0; i < count; i += 1)
      next[i] =
        (now[i] ?? 0) * 0.5 +
        ((now[(i + 2) % count] ?? 0) + (now[(i - 2 + count) % count] ?? 0)) * 0.25;
    now = next;
  }
  return now;
}

/** Every pass through a crossing, in order, each on the other side of the plait from the last. */
export function crossingsOf(points: Float64Array): Pass[] {
  const count = points.length / 2;
  const x = (i: number) => points[(i % count) * 2] ?? 0;
  const y = (i: number) => points[(i % count) * 2 + 1] ?? 0;
  // Points are evenly spaced, so two pieces further apart than one length can't meet, and the next
  // many of them can't either.
  const step = Math.hypot(x(1) - x(0), y(1) - y(0)) || 1;
  const found: { at: number; pair: number }[] = [];
  let pair = 0;
  for (let i = 0; i < count; i += 1) {
    let j = i + 2;
    while (j < count - (i === 0 ? 1 : 0)) {
      const apart = Math.hypot(x(i) - x(j), y(i) - y(j));
      if (apart > step * 2.5) {
        j += Math.max(1, Math.floor(apart / step - 2));
        continue;
      }
      const [ax, ay] = [x(i + 1) - x(i), y(i + 1) - y(i)];
      const [bx, by] = [x(j + 1) - x(j), y(j + 1) - y(j)];
      const cross = ax * by - ay * bx;
      if (cross !== 0) {
        const [dx, dy] = [x(j) - x(i), y(j) - y(i)];
        const s = (dx * by - dy * bx) / cross;
        const t = (dx * ay - dy * ax) / cross;
        if (s >= 0 && s < 1 && t >= 0 && t < 1) {
          found.push({ at: i + s, pair }, { at: j + t, pair });
          pair += 1;
        }
      }
      j += 1;
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ at }, turn) => ({ at, over: turn % 2 === 0 }));
}

const tau = Math.PI * 2;

/** A sikku kolam: one line round twenty-five dots, the same from all four sides. */
function sikku(): { raw: number[]; dots: number[]; pitch: number } {
  const kolam = makeKolam({
    cols: 3,
    rows: 3,
    grid: "diamond",
    symmetry: "rotational",
    seed: 6,
    unit: 1,
  });
  return { ...drawn(kolam), pitch: Math.SQRT2 };
}

/** The kolam's one line as many points, and its dots. */
const drawn = ({ loops, dots }: Kolam) => {
  const raw: number[] = [];
  const curves = loops[0]?.curves ?? [];
  for (let piece = 0; piece < curves.length; piece += 8)
    for (let t = 0; t < 16; t += 1) raw.push(...pointOn(curves, piece, t / 16));
  return { raw, dots: [...dots] };
};

/** Two strands plaited round two rows of dots, carried along on a wave. */
function wave() {
  const [cols, rows] = [7, 2];
  const lattice = squareLattice(cols, rows);
  // No mirrors inside the grid: with an odd number of columns that is one unbroken line.
  const plain = layLattice(lattice, "none", 1, 0, 0);
  const mirrors = designMirrors(lattice, [], 1, 1);
  const plait = drawn({ dots: plain.dots, loops: drawLoops(plain, mirrors, 0, () => 0) });
  const carry = (list: number[]) => {
    for (let i = 0; i < list.length; i += 2) {
      const [along, across] = [list[i] ?? 0, list[i + 1] ?? 0];
      const angle = (along / cols) * tau;
      // Across the plait is across the wave too, so the plait keeps its width as it bends.
      const slope = Math.atan(0.56 * Math.cos(angle));
      list[i] = along - across * Math.sin(slope);
      list[i + 1] = 0.62 * Math.sin(angle) + across * Math.cos(slope);
    }
    return list;
  };
  return { raw: carry(plait.raw), dots: carry(plait.dots), pitch: 1 };
}

/** A lotus from above: eight petals in one line that goes three times round, a dot in each. */
function lotus() {
  const raw: number[] = [];
  const dots: number[] = [0, 0];
  const count = 1440;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * tau * 3;
    const swell = Math.cos((angle * 8) / 3);
    // Fuller at the tips than a plain wave, and drawn to a soft point there.
    const far = 2.5 + 1.28 * swell + 0.24 * Math.max(0, swell) ** 6;
    raw.push(Math.cos(angle) * far, Math.sin(angle) * far);
  }
  for (let petal = 0; petal < 8; petal += 1) {
    const angle = (petal / 8) * tau;
    dots.push(Math.cos(angle) * 3.15, Math.sin(angle) * 3.15);
    dots.push(Math.cos(angle) * 0.62, Math.sin(angle) * 0.62);
    dots.push(Math.cos(angle + tau / 16) * 2.1, Math.sin(angle + tau / 16) * 2.1);
  }
  return { raw, dots, pitch: 1.36 };
}

const patterns = { sikku, lotus, wave };
/** How far each one's turns are eased before a band is laid on it. */
const ease = { sikku: 10, lotus: 60, wave: 90 };

/** Works a pattern out: its line, its dots and its crossings, 1 from the middle to its far side. */
export function kolamLine(pattern: KolamPattern3D, count = 1600): KolamLine {
  const { raw, dots, pitch } = patterns[pattern]();
  const line = eased(even(raw, count), ease[pattern]);
  let [wide, tall] = [0, 0];
  for (let i = 0; i < line.length; i += 2) {
    wide = Math.max(wide, Math.abs(line[i] ?? 0));
    tall = Math.max(tall, Math.abs(line[i + 1] ?? 0));
  }
  const scale = 1 / Math.max(wide, tall);
  const points = even(
    Array.from(line, (value) => value * scale),
    count,
  );
  const step = Math.hypot((points[2] ?? 0) - (points[0] ?? 0), (points[3] ?? 0) - (points[1] ?? 0));
  let sharpest = 0;
  const way = (i: number) => {
    const at = (n: number) => points[(n + count * 2) % (count * 2)] ?? 0;
    return Math.atan2(at(i * 2 + 3) - at(i * 2 + 1), at(i * 2 + 2) - at(i * 2));
  };
  for (let i = 0; i < count; i += 1) {
    const turn = way(i + 3) - way(i);
    sharpest = Math.max(sharpest, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / 3);
  }
  return {
    points,
    step,
    dots: Float64Array.from(dots, (value) => value * scale),
    passes: crossingsOf(points),
    reach: [wide * scale, tall * scale],
    pitch: pitch * scale,
    tight: step / (sharpest || 1),
  };
}

/** The flat kolam as the `d` of an SVG path, with a gap where it goes under itself. */
export function flatPath(line: KolamLine, gap: number, size: number): string {
  const count = line.points.length / 2;
  const reach = gap / line.step;
  const under = new Uint8Array(count);
  for (const { at, over } of line.passes) {
    if (over) continue;
    for (let i = Math.ceil(at - reach); i <= at + reach; i += 1) under[(i + count) % count] = 1;
  }
  const place = (i: number) =>
    [0, 1].map((axis) => ((line.points[(i % count) * 2 + axis] ?? 0) * size).toFixed(1)).join(" ");
  let d = "";
  // It starts in a gap where there is one, so no stretch is cut in two by the line's own start.
  const start = Math.max(0, under.indexOf(1));
  for (let n = 0; n < count; n += 1) {
    if (under[(start + n) % count]) continue;
    const from = n;
    while (n + 1 < count && !under[(start + n + 1) % count]) n += 1;
    d += `M${place(start + from)}`;
    // Curves through every fourth point, each bending toward the one between: smooth at any size.
    const bends = Math.max(1, Math.round((n - from) / 4));
    for (let bend = 0; bend < bends; bend += 1) {
      const at = (share: number) => start + from + ((n - from) * (bend + share)) / bends;
      const [a, m, b] = [at(0), at(0.5), at(1)].map((i) => Math.round(i) % count);
      const pull = [0, 1].map((axis) => {
        const value = (i = 0) => line.points[i * 2 + axis] ?? 0;
        return ((2 * value(m) - (value(a) + value(b)) / 2) * size).toFixed(1);
      });
      d += `Q${pull.join(" ")} ${place(b ?? 0)}`;
    }
  }
  return d;
}

/** The same few random numbers every time, for the small unevenness of a hand-placed dot. */
export const uneven = kolamRandom;
