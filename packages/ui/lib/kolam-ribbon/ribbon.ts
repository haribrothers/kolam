// A kolam's line as a solid ribbon: a flat band with rounded edges and real thickness that rises
// over itself and dips under. Plain numbers, so it can be checked without drawing anything.
import type { KolamLine } from "./line";

export interface RibbonShape {
  /** How wide the band is, how thick, and how high it lifts over a crossing, in the line's units. */
  width: number;
  thickness: number;
  lift: number;
}

export interface Ribbon {
  position: Float32Array;
  normal: Float32Array;
  /** How far along the line, and round the band's edge, each from 0 to 1. */
  uv: Float32Array;
  index: Uint32Array;
  /** Points round the band, and pieces along it: each piece is `around` × 6 of the index. */
  around: number;
  pieces: number;
}

const smooth = (share: number) => share * share * (3 - 2 * share);

/** The band's sizes from the three options, 0 to 1 each, for a pattern's own spacing of dots. */
export function ribbonShape(
  { pitch, tight }: Pick<KolamLine, "pitch" | "tight">,
  options: { width: number; thickness: number; lift: number },
): RibbonShape {
  // Wider than its tightest turn, the band would fold over itself on the inside of it.
  const width = Math.min(pitch * (0.1 + 0.3 * options.width), tight * 1.7);
  const thickness = Math.min(width * 0.85, pitch * (0.02 + 0.24 * options.thickness));
  return { width, thickness, lift: pitch * 0.26 * options.lift };
}

/**
 * The height of the band's middle at each point. It is level across each crossing and eases from
 * one to the next, and two strands always have air between them, even with no lift at all.
 */
export function heights(line: KolamLine, { width, thickness, lift }: RibbonShape): Float64Array {
  const count = line.points.length / 2;
  const height = new Float64Array(count);
  const apart = thickness * 1.45 + lift;
  const low = thickness / 2;
  const { passes } = line;
  if (passes.length === 0) return height.fill(low);
  passes.forEach((pass, n) => {
    const next = passes[(n + 1) % passes.length] ?? pass;
    const span = (next.at - pass.at + count) % count || count;
    // Level for as long as the other strand is beneath it, where there is room for that.
    const level = Math.min(span * 0.1, (width * 0.35) / line.step);
    const [from, to] = [pass.over ? 1 : 0, next.over ? 1 : 0];
    for (let i = Math.ceil(pass.at); i < pass.at + span; i += 1) {
      const share = Math.min(1, Math.max(0, (i - pass.at - level) / (span - level * 2)));
      height[i % count] = low + apart * (from + (to - from) * smooth(share));
    }
  });
  // Where two crossings are close the band has to rise steeply. Drawing the heights out along the
  // line turns that corner into a curve, and the rise is made up again so nothing comes to touch.
  const reach = Math.max(1, Math.round((width * 0.55) / line.step));
  const soft = drawnOut(drawnOut(height, reach), reach);
  const at = (list: Float64Array, i: number) => list[Math.round(i) % count] ?? 0;
  const highest = Math.min(...passes.filter((pass) => pass.over).map((pass) => at(soft, pass.at)));
  const lowest = Math.max(...passes.filter((pass) => !pass.over).map((pass) => at(soft, pass.at)));
  const made = apart / Math.max(apart * 0.4, highest - lowest);
  return soft.map((value) => low + (value - low) * made);
}

/** Each value as the mean of its neighbours on a closed line. */
function drawnOut(list: Float64Array, reach: number): Float64Array {
  const count = list.length;
  const at = (i: number) => list[(i + count) % count] ?? 0;
  let sum = 0;
  for (let i = -reach; i <= reach; i += 1) sum += at(i);
  return list.map((_, i) => {
    const mean = sum / (reach * 2 + 1);
    sum += at(i + reach + 1) - at(i - reach);
    return mean;
  });
}

/** Points round the band's edge, flat above and below and rounded at the sides, with normals. */
function outline(width: number, thickness: number) {
  const corner = Math.min(thickness / 2, width / 2);
  const round: { x: number; y: number; nx: number; ny: number }[] = [];
  // Its upper corners are what the light plays on; the lower ones hardly show.
  const add = (cx: number, cy: number, from: number, steps: number) => {
    for (let i = 0; i <= steps; i += 1) {
      const angle = from + (i / steps) * (Math.PI / 2);
      const [nx, ny] = [Math.cos(angle), Math.sin(angle)];
      round.push({ x: cx + nx * corner, y: cy + ny * corner, nx, ny });
    }
  };
  const [side, top] = [width / 2 - corner, thickness / 2 - corner];
  add(side, top, 0, 4);
  // The top is a shallow dome rather than a flat plane, so light travels over it as it turns.
  const crown = Math.min(thickness * 0.3, width * 0.09);
  for (const share of [0.75, 0.38, 0, -0.38, -0.75]) {
    const lean = (share * crown * 2) / (side || 1);
    const length = Math.hypot(lean, 1);
    round.push({
      x: side * share,
      y: thickness / 2 + crown * (1 - share * share),
      nx: lean / length,
      ny: 1 / length,
    });
  }
  add(-side, top, Math.PI / 2, 4);
  add(-side, -top, Math.PI, 2);
  add(side, -top, Math.PI * 1.5, 2);
  return round;
}

/** The whole band, closed on itself. Its height is z, and the kolam lies in x and y. */
export function buildRibbon(line: KolamLine, shape: RibbonShape): Ribbon {
  const count = line.points.length / 2;
  const height = heights(line, shape);
  const edge = outline(shape.width, shape.thickness);
  const around = edge.length;
  // One more ring than there are points: the last sits on the first, at the other end of the line.
  const position = new Float32Array((count + 1) * around * 3);
  const normal = new Float32Array((count + 1) * around * 3);
  const uv = new Float32Array((count + 1) * around * 2);
  const index = new Uint32Array(count * around * 6);
  for (let ring = 0; ring <= count; ring += 1) {
    const { place, side, up } = frameAt(line, height, ring);
    edge.forEach((point, n) => {
      const v = ring * around + n;
      for (let axis = 0; axis < 3; axis += 1) {
        const [s, u] = [side[axis] ?? 0, up[axis] ?? 0];
        position[v * 3 + axis] = (place[axis] ?? 0) + s * point.x + u * point.y;
        normal[v * 3 + axis] = s * point.nx + u * point.ny;
      }
      uv[v * 2] = ring / count;
      uv[v * 2 + 1] = n / around;
      if (ring === count) return;
      const beside = ring * around + ((n + 1) % around);
      index.set(
        [v, v + around, beside, beside, v + around, beside + around],
        (ring * around + n) * 6,
      );
    });
  }
  return { position, normal, uv, index, around, pieces: count };
}

type Three = readonly [number, number, number];

/** Where the band is at a point of the line, and which way it faces there. */
export function frameAt(
  line: KolamLine,
  height: Float64Array,
  at: number,
): { place: Three; along: Three; side: Three; up: Three } {
  const count = height.length;
  const point = (i: number): Three => {
    const n = ((i % count) + count) % count;
    return [line.points[n * 2] ?? 0, line.points[n * 2 + 1] ?? 0, height[n] ?? 0];
  };
  const whole = Math.floor(at);
  const share = at - whole;
  const mix = (a: Three, b: Three): Three => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
  ];
  const lead = (i: number): Three => {
    const [a, b] = [point(i - 1), point(i + 1)];
    return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  };
  const [x, y, z] = mix(lead(whole), lead(whole + 1));
  const long = Math.hypot(x, y, z) || 1;
  const flat = Math.hypot(x, y) || 1;
  const along: Three = [x / long, y / long, z / long];
  // The side stays level, so the band climbs over a crossing without leaning.
  const side: Three = [y / flat, -x / flat, 0];
  const up: Three = [
    side[1] * along[2] - side[2] * along[1],
    side[2] * along[0] - side[0] * along[2],
    side[0] * along[1] - side[1] * along[0],
  ];
  return { place: mix(point(whole), point(whole + 1)), along, side, up };
}
