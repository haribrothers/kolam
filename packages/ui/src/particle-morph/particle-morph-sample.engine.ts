// Turns a picture of a shape into places for particles: the outline first, so the edge is sharp,
// then the inside, spread evenly with no two on top of each other. Plain numbers in and out.

/** How much of each pixel the shape covers, 0 to 255, row by row. */
export interface Mask {
  alpha: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

/** x, y and the angle of the edge nearby per place. x and y are in pixels of the mask. */
export type Places = Float32Array;

/** The same random numbers each time, so a shape's particles always sit alike. */
export const seeded = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (list: number[], random: () => number) => {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j] as number, list[i] as number];
  }
  return list;
};

/** A sheet of numbers blurred both ways. */
const soften = (sheet: ArrayLike<number>, width: number, height: number, reach: number) => {
  let from = Float32Array.from(sheet);
  for (const [step, next, line, lines] of [
    [1, width, width, height],
    [width, 1, height, width],
  ] as const) {
    const to = new Float32Array(from.length);
    for (let n = 0; n < lines; n += 1) {
      const at = (i: number) => from[n * next + Math.min(line - 1, Math.max(0, i)) * step] ?? 0;
      let sum = 0;
      for (let i = -reach; i <= reach; i += 1) sum += at(i);
      for (let i = 0; i < line; i += 1) {
        to[n * next + i * step] = sum / (reach * 2 + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    from = to;
  }
  return from;
};

/** The pixels inside the shape, and those of them on its edge. */
const inside = ({ alpha, width, height }: Mask) => {
  const [all, edge]: [number[], number[]] = [[], []];
  const on = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && (alpha[y * width + x] ?? 0) > 127;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (!on(x, y)) continue;
      all.push(y * width + x);
      if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1))
        edge.push(y * width + x);
    }
  return { all, edge };
};

/** The same picture with `by` pixels made into one each way. */
const coarser = ({ alpha, width, height }: Mask, by: number) => {
  const [wide, tall] = [Math.ceil(width / by), Math.ceil(height / by)];
  const mean = new Float32Array(wide * tall);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const at = Math.floor(y / by) * wide + Math.floor(x / by);
      mean[at] = (mean[at] ?? 0) + (alpha[y * width + x] ?? 0) / (by * by);
    }
  return { alpha: mean, width: wide, height: tall };
};

/**
 * Each place with the way the edges round it run, for marks that lie along them. Both sides of a
 * thin line pull the same way here, where a plain slope would cancel out between them.
 */
export const withAngles = (mask: Mask, found: readonly number[]): Places => {
  // The way of an edge is a broad thing, so a picture a third as fine tells it as well.
  const by = Math.max(1, Math.round(Math.max(mask.width, mask.height) / 140));
  const { alpha, width, height } = coarser(mask, by);
  const reach = Math.max(2, Math.round(Math.max(width, height) * 0.035));
  const soft = soften(alpha, width, height, 1);
  const [along, across] = [new Float32Array(soft.length), new Float32Array(soft.length)];
  for (let y = 1; y < height - 1; y += 1)
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const dx = (soft[i + 1] ?? 0) - (soft[i - 1] ?? 0);
      const dy = (soft[i + width] ?? 0) - (soft[i - width] ?? 0);
      along[i] = dx * dx - dy * dy;
      across[i] = 2 * dx * dy;
    }
  // Deep inside, where no edge is near, the ones further off decide.
  const [a, b] = [along, across].map((sheet) => {
    const near = soften(soften(sheet, width, height, reach), width, height, reach);
    const far = soften(soften(near, width, height, reach * 3), width, height, reach * 3);
    return near.map((value, i) => value + (far[i] ?? 0) * 0.1);
  });
  const places = new Float32Array(found.length * 3);
  found.forEach((pixel, i) => {
    const [x, y] = [pixel % mask.width, Math.floor(pixel / mask.width)];
    const at = Math.floor(y / by) * width + Math.floor(x / by);
    const angle = Math.atan2(b?.[at] ?? 0, a?.[at] ?? 0) / 2 + Math.PI / 2;
    places.set([x + 0.5, y + 0.5, angle], i * 3);
  });
  return places;
};

/**
 * `count` pixels of a shape. None is nearer to another than the shape's size allows, and a third
 * of them at most sit on its outline.
 */
export function pickPixels(mask: Mask, count: number, seed = 7): number[] {
  const { all, edge } = inside(mask);
  if (all.length === 0 || count === 0) return [];
  const random = seeded(seed);
  const { width } = mask;
  const found: number[] = [];
  let near = Math.max(1, Math.sqrt(all.length / count) * 1.1);
  const inner = shuffle(all, random);
  const outline = shuffle(edge, random);
  for (let round = 0; round < 24 && found.length < count; round += 1, near *= 0.86) {
    // A grid of cells as wide as the gap: only a place's own cell and those beside it can be near.
    const size = Math.max(1, near);
    // One cell more on every side, so those beside a place are always there to look in. Each cell
    // holds the last place put in it, and each place the one before it: 0 is none.
    const across = Math.ceil(width / size) + 2;
    const last = new Uint16Array(across * (Math.ceil(mask.height / size) + 2));
    const before = new Uint16Array(count + 1);
    const cell = (x: number, y: number) =>
      (Math.floor(y / size) + 1) * across + Math.floor(x / size) + 1;
    const put = (n: number) => {
      const pixel = found[n] ?? 0;
      const key = cell(pixel % width, Math.floor(pixel / width));
      before[n + 1] = last[key] ?? 0;
      last[key] = n + 1;
    };
    for (let n = 0; n < found.length; n += 1) put(n);
    const free = (pixel: number) => {
      const [x, y] = [pixel % width, Math.floor(pixel / width)];
      const middle = cell(x, y);
      for (let row = middle - across; row <= middle + across; row += across)
        for (let key = row - 1; key <= row + 1; key += 1)
          for (let n = last[key] ?? 0; n > 0; n = before[n] ?? 0) {
            const other = found[n - 1] ?? 0;
            const [ox, oy] = [(other % width) - x, Math.floor(other / width) - y];
            if (ox * ox + oy * oy < near * near) return false;
          }
      return true;
    };
    const most = Math.ceil(count / 3);
    for (const list of round === 0 ? [outline, inner] : [inner])
      for (const pixel of list) {
        if (found.length >= (list === outline ? most : count)) break;
        if (!free(pixel)) continue;
        found.push(pixel);
        put(found.length - 1);
      }
    if (near <= 1) break;
  }
  return found;
}

/** Those pixels as places, with the way the edge runs near each. */
export const samplePlaces = (mask: Mask, count: number, seed?: number): Places =>
  withAngles(mask, pickPixels(mask, count, seed));

/** Places on an even grid of rows set half a step apart: how a word is dotted. */
export function gridPlaces(mask: Mask, gap: number, most: number): Places {
  const { alpha, width, height } = mask;
  let found: number[] = [];
  // Further apart where there are too few particles for the whole word.
  for (let step = Math.max(1, gap); ; step *= 1.08) {
    found = [];
    const row = step * 0.866;
    for (let line = 0; line * row < height; line += 1)
      for (let x = (line % 2) * (step / 2); x < width; x += step) {
        const pixel = Math.floor(line * row) * width + Math.floor(x);
        if ((alpha[pixel] ?? 0) > 127) found.push(pixel);
      }
    if (found.length <= most) break;
  }
  return withAngles(mask, found);
}
