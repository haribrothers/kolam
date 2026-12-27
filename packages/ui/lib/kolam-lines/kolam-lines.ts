// The sikku kolam's line, worked out on a grid of pulli dots by the mirror-curve method. Each dot
// sits at the centre of a cell. The line runs diagonally from the middle of one cell side to the
// middle of the next, so in each cell it can take four short pieces, one cutting each corner. At
// the middle of every side between two dots there is either nothing, and the line crosses
// straight through, or a mirror, and it bounces back round the dot. The grid's outer sides are
// all mirrors. Following the line from piece to piece closes it into loops; a design with one
// loop is one continuous line, the classic sikku.

/** The dots on a square grid, or on one turned 45° so the dots sit in staggered rows. */
export type KolamGrid = "square" | "diamond";

/** Which mirror layouts are allowed: any, or only ones that look the same reflected or turned. */
export type KolamSymmetry = "none" | "mirror" | "four-way" | "rotational";

/** Where a point of the lattice lands on the plane: the box's centre is 0, one unit a dot step. */
type Place = (x: number, y: number) => [number, number];

/** A grid of cells, the dots that are present and the sides between them. */
export interface Lattice {
  cols: number;
  rows: number;
  /** 1 for a cell that holds a dot. */
  present: Uint8Array;
  /** Each side's two cells, -1 where the side is the grid's edge. */
  sideA: Int32Array;
  sideB: Int32Array;
  /** 1 for a side that runs up and down, between a left and a right cell. */
  upright: Uint8Array;
  /** The middle of each side, in lattice units. */
  sideX: Float64Array;
  sideY: Float64Array;
  /** For each piece end (piece × 2 + end), the side it touches. */
  endSide: Int32Array;
  /** Each side's four piece ends: two in cell A, two in cell B; -1 where there is no cell. */
  ports: Int32Array;
  /** Sides with a dot on both sides: the only places a mirror can be set or taken away. */
  inner: Int32Array;
  /** Lattice point to plane, and back. */
  place: Place;
  unplace: Place;
}

/** Which cells' corners each piece cuts: top left, top right, bottom right, bottom left. */
const corners = 4;

function buildLattice(
  cols: number,
  rows: number,
  present: Uint8Array,
  place: Place,
  unplace: Place,
): Lattice {
  const cell = (i: number, j: number) =>
    i >= 0 && j >= 0 && i < cols && j < rows && present[j * cols + i] ? j * cols + i : -1;
  const sideA: number[] = [];
  const sideB: number[] = [];
  const upright: number[] = [];
  const sideX: number[] = [];
  const sideY: number[] = [];
  const index = new Map<number, number>();
  const keyOf = (x2: number, y2: number) => y2 * (2 * cols + 3) + x2;
  const add = (a: number, b: number, up: boolean, x: number, y: number) => {
    if (a < 0 && b < 0) return;
    index.set(keyOf(Math.round(x * 2), Math.round(y * 2)), sideA.length);
    sideA.push(a);
    sideB.push(b);
    upright.push(up ? 1 : 0);
    sideX.push(x);
    sideY.push(y);
  };
  // Upright sides between the cell on the left (A) and the one on the right (B).
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) add(cell(i - 1, j), cell(i, j), true, i, j + 0.5);
  }
  // Level sides between the cell above (A) and the one below (B).
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i < cols; i += 1) add(cell(i, j - 1), cell(i, j), false, i + 0.5, j);
  }
  const sideAt = (x: number, y: number) => index.get(keyOf(Math.round(x * 2), Math.round(y * 2)));

  const endSide = new Int32Array(cols * rows * corners * 2).fill(-1);
  const ports = new Int32Array(sideA.length * 4).fill(-1);
  const end = (c: number, corner: number, e: number) => (c * corners + corner) * 2 + e;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const c = cell(i, j);
      if (c < 0) continue;
      const left = sideAt(i, j + 0.5) ?? -1;
      const right = sideAt(i + 1, j + 0.5) ?? -1;
      const top = sideAt(i + 0.5, j) ?? -1;
      const bottom = sideAt(i + 0.5, j + 1) ?? -1;
      // Top left runs left side → top side; top right top → right; bottom right right → bottom;
      // bottom left bottom → left.
      const ends: [number, number][] = [
        [left, top],
        [top, right],
        [right, bottom],
        [bottom, left],
      ];
      ends.forEach(([from, to], corner) => {
        endSide[end(c, corner, 0)] = from;
        endSide[end(c, corner, 1)] = to;
      });
      // Ports, in each side's order: cell A's two then cell B's two, the upper (or left) first.
      // This cell is B for its left and top sides and A for its right and bottom sides.
      ports[left * 4 + 2] = end(c, 0, 0);
      ports[left * 4 + 3] = end(c, 3, 1);
      ports[top * 4 + 2] = end(c, 0, 1);
      ports[top * 4 + 3] = end(c, 1, 0);
      ports[right * 4 + 0] = end(c, 1, 1);
      ports[right * 4 + 1] = end(c, 2, 0);
      ports[bottom * 4 + 0] = end(c, 3, 0);
      ports[bottom * 4 + 1] = end(c, 2, 1);
    }
  }
  const inner = sideA.flatMap((a, side) => (a >= 0 && (sideB[side] ?? -1) >= 0 ? [side] : []));
  return {
    cols,
    rows,
    present,
    sideA: Int32Array.from(sideA),
    sideB: Int32Array.from(sideB),
    upright: Uint8Array.from(upright),
    sideX: Float64Array.from(sideX),
    sideY: Float64Array.from(sideY),
    endSide,
    ports,
    inner: Int32Array.from(inner),
    place,
    unplace,
  };
}

/** A full grid of `cols` × `rows` dots, centred on the plane. */
export function squareLattice(cols: number, rows: number): Lattice {
  return buildLattice(
    cols,
    rows,
    new Uint8Array(cols * rows).fill(1),
    (x, y) => [x - cols / 2, y - rows / 2],
    (x, y) => [x + cols / 2, y + rows / 2],
  );
}

/**
 * Dots in staggered rows, a dot at the centre: every point (k, l) of a unit grid with k + l even,
 * |k| ≤ `reachX` and |l| ≤ `reachY`. Neighbouring dots are diagonal steps apart, so the line runs
 * across and up and down between them.
 */
export function diamondLattice(reachX: number, reachY: number): Lattice {
  const low = -Math.floor((reachX + reachY) / 2) - 1;
  const size = (reachX + reachY + 4) | 0;
  const cols = size;
  const rows = size;
  const present = new Uint8Array(cols * rows);
  // Cell (i, j) is the lattice point (u, v) = (i + low, j + low); its dot is at k = u − v, l = u + v.
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const u = i + low;
      const v = j + low;
      if (Math.abs(u - v) <= reachX && Math.abs(u + v) <= reachY) present[j * cols + i] = 1;
    }
  }
  return buildLattice(
    cols,
    rows,
    present,
    (x, y) => {
      const u = x - 0.5 + low;
      const v = y - 0.5 + low;
      return [u - v, u + v];
    },
    (k, l) => [(k + l) / 2 + 0.5 - low, (l - k) / 2 + 0.5 - low],
  );
}

/** The plane's reflections and turns each symmetry keeps. */
function movesOf(symmetry: KolamSymmetry, quarter: boolean): Place[] {
  switch (symmetry) {
    case "mirror":
      return [(x, y) => [-x, y]];
    case "four-way":
      return [(x, y) => [-x, y], (x, y) => [x, -y]];
    case "rotational":
      return quarter ? [(x, y) => [-y, x]] : [(x, y) => [-x, -y]];
    default:
      return [];
  }
}

/**
 * The inner sides grouped so each group sets or clears its mirrors together, which keeps the
 * layout symmetric. A side whose image falls off the grid stays in its own group. Rotational
 * symmetry turns by a quarter when the grid fits itself turned, and by a half otherwise.
 */
export function sideGroups(lattice: Lattice, symmetry: KolamSymmetry): Int32Array[] {
  const { inner, sideX, sideY, place, unplace } = lattice;
  const isInner = new Map<number, number>();
  const keyOf = (x: number, y: number) =>
    Math.round(y * 2) * (2 * lattice.cols + 3) + Math.round(x * 2);
  for (const side of inner) isInner.set(keyOf(sideX[side] ?? 0, sideY[side] ?? 0), side);
  const imageOf = (side: number, move: Place) => {
    const [px, py] = place(sideX[side] ?? 0, sideY[side] ?? 0);
    const [mx, my] = move(px, py);
    const [x, y] = unplace(mx, my);
    if (Math.abs(x * 2 - Math.round(x * 2)) > 1e-6 || Math.abs(y * 2 - Math.round(y * 2)) > 1e-6)
      return undefined;
    return isInner.get(keyOf(x, y));
  };
  const quarterFits =
    symmetry === "rotational" &&
    Array.from(inner).every((side) => imageOf(side, (x, y) => [-y, x]) !== undefined);
  const moves = movesOf(symmetry, quarterFits);

  const parent = new Map<number, number>();
  const find = (side: number): number => {
    let root = side;
    while (parent.get(root) !== root) root = parent.get(root) ?? root;
    parent.set(side, root);
    return root;
  };
  for (const side of inner) parent.set(side, side);
  for (const side of inner) {
    for (const move of moves) {
      const image = imageOf(side, move);
      if (image !== undefined) parent.set(find(image), find(side));
    }
  }
  const groups = new Map<number, number[]>();
  for (const side of inner) {
    const root = find(side);
    const list = groups.get(root) ?? [];
    list.push(side);
    groups.set(root, list);
  }
  return [...groups.values()].map((list) => Int32Array.from(list));
}

/** Which piece end each piece end joins at its side, given the mirrors (1 = mirror). */
function joins(lattice: Lattice, mirrors: Uint8Array): Int32Array {
  const partner = new Int32Array(lattice.endSide.length).fill(-1);
  const link = (a: number, b: number) => {
    if (a < 0 || b < 0) return;
    partner[a] = b;
    partner[b] = a;
  };
  const { ports } = lattice;
  for (let side = 0; side < mirrors.length; side += 1) {
    const p = side * 4;
    const [p0, p1, p2, p3] = [
      ports[p] ?? -1,
      ports[p + 1] ?? -1,
      ports[p + 2] ?? -1,
      ports[p + 3] ?? -1,
    ];
    if (mirrors[side]) {
      link(p0, p1);
      link(p2, p3);
    } else {
      // Straight through: the upper piece on one side carries on as the lower on the other.
      link(p0, p3);
      link(p1, p2);
    }
  }
  return partner;
}

/** One loop of the line: each step a piece × 2 + the end it is entered by. */
type Loop = Int32Array;

/** Every loop of the line for a mirror layout, longest first. */
function traceLoops(lattice: Lattice, mirrors: Uint8Array): Loop[] {
  const partner = joins(lattice, mirrors);
  const pieces = lattice.cols * lattice.rows * corners;
  const seen = new Uint8Array(pieces);
  const loops: Loop[] = [];
  for (let start = 0; start < pieces; start += 1) {
    if (seen[start] || !lattice.present[(start / corners) | 0]) continue;
    const steps: number[] = [];
    let piece = start;
    let entry = 0;
    while (!seen[piece]) {
      seen[piece] = 1;
      steps.push(piece * 2 + entry);
      const next = partner[piece * 2 + (1 - entry)] ?? -1;
      if (next < 0) break;
      piece = next >> 1;
      entry = next & 1;
    }
    loops.push(Int32Array.from(steps));
  }
  return loops.sort((a, b) => b.length - a.length);
}

/** How many loops a mirror layout makes, and which loop each piece belongs to. */
function loopsOf(lattice: Lattice, mirrors: Uint8Array): { count: number; owner: Int32Array } {
  const partner = joins(lattice, mirrors);
  const pieces = lattice.cols * lattice.rows * corners;
  const owner = new Int32Array(pieces).fill(-1);
  let count = 0;
  for (let start = 0; start < pieces; start += 1) {
    if (owner[start] !== -1 || !lattice.present[(start / corners) | 0]) continue;
    let piece = start;
    let entry = 0;
    while (owner[piece] === -1) {
      owner[piece] = count;
      const next = partner[piece * 2 + (1 - entry)] ?? -1;
      if (next < 0) break;
      piece = next >> 1;
      entry = next & 1;
    }
    count += 1;
  }
  return { count, owner };
}

/** A small seeded random source: the same seed gives the same numbers. */
export function kolamRandom(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The mirror layout with every grid-edge side a mirror and every inner side open. */
function edgeMirrors(lattice: Lattice): Uint8Array {
  const mirrors = new Uint8Array(lattice.sideA.length);
  for (let side = 0; side < mirrors.length; side += 1) {
    if ((lattice.sideA[side] ?? -1) < 0 || (lattice.sideB[side] ?? -1) < 0) mirrors[side] = 1;
  }
  return mirrors;
}

const flip = (mirrors: Uint8Array, group: Int32Array) => {
  for (const side of group) mirrors[side] = mirrors[side] ? 0 : 1;
};

/** Whether a side's piece ends belong to two different loops, so a flip there joins them. */
const meetsTwo = (lattice: Lattice, owner: Int32Array, side: number) => {
  const seen = new Set<number>();
  for (let p = 0; p < 4; p += 1) {
    const end = lattice.ports[side * 4 + p] ?? -1;
    if (end >= 0) seen.add(owner[end >> 1] ?? -1);
  }
  return seen.size > 1;
};

/**
 * Steps a mirror layout towards `target` loops by flipping groups of sides, a bounded number of
 * times. While there are too many loops it flips where two loops meet, which joins them; while
 * there are too few it flips where one loop passes twice, which may split it. It keeps a flip
 * that brings the count closer and sometimes one that keeps it, so designs vary.
 */
function settle(
  lattice: Lattice,
  groups: readonly Int32Array[],
  mirrors: Uint8Array,
  target: number,
  random: () => number,
  tries: number,
): Uint8Array {
  const groupOf = new Int32Array(lattice.sideA.length).fill(-1);
  groups.forEach((group, index) => {
    for (const side of group) groupOf[side] = index;
  });
  let current = loopsOf(lattice, mirrors);
  let best = mirrors.slice();
  let bestGap = Math.abs(current.count - target);
  for (let attempt = 0; attempt < tries && bestGap > 0; attempt += 1) {
    const gap = current.count - target;
    // Look for a side of the right kind; fall back to any side.
    let side = lattice.inner[Math.floor(random() * lattice.inner.length)] ?? -1;
    for (let look = 0; look < 24; look += 1) {
      const candidate = lattice.inner[Math.floor(random() * lattice.inner.length)] ?? -1;
      if (candidate >= 0 && meetsTwo(lattice, current.owner, candidate) === gap > 0) {
        side = candidate;
        break;
      }
    }
    const group = groups[groupOf[side] ?? -1];
    if (!group) continue;
    flip(mirrors, group);
    const next = loopsOf(lattice, mirrors);
    const nextGap = Math.abs(next.count - target);
    if (nextGap < Math.abs(gap) || (nextGap === Math.abs(gap) && random() < 0.3)) {
      current = next;
      if (nextGap < bestGap) {
        best = mirrors.slice();
        bestGap = nextGap;
      }
    } else flip(mirrors, group);
  }
  return best;
}

/**
 * A new mirror layout for `seed`: random mirrors on a share of the inner sides, kept symmetric,
 * then nudged to the number of loops asked for. When the symmetry makes that number impossible
 * it settles for the nearest it finds.
 */
export function designMirrors(
  lattice: Lattice,
  groups: readonly Int32Array[],
  loops: number,
  seed: number,
): Uint8Array {
  const random = kolamRandom(seed);
  const mirrors = edgeMirrors(lattice);
  // Between a quarter and a half of the sides get mirrors: fewer gives long straight runs,
  // more gives small closed rings round single dots.
  const share = 0.25 + random() * 0.25;
  for (const group of groups) if (random() < share) flip(mirrors, group);
  return settle(lattice, groups, mirrors, loops, random, 800);
}

/**
 * The same design with a few groups of mirrors flipped, keeping the number of loops as close to
 * `loops` as before. Returns undefined when no flip it tried keeps it, which leaves the design
 * as it is.
 */
export function weaveMirrors(
  lattice: Lattice,
  groups: readonly Int32Array[],
  mirrors: Uint8Array,
  loops: number,
  random: () => number,
): Uint8Array | undefined {
  if (groups.length === 0) return undefined;
  const gap = Math.abs(loopsOf(lattice, mirrors).count - loops);
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const next = mirrors.slice();
    const flips = 1 + Math.floor(random() * 3);
    for (let n = 0; n < flips; n += 1) {
      const group = groups[Math.floor(random() * groups.length)];
      if (group) flip(next, group);
    }
    if (Math.abs(loopsOf(lattice, next).count - loops) <= gap) return next;
  }
  return undefined;
}

// The line as curves.

/** The grid as it sits on the page: the lattice, its symmetric sides and where its dots land. */
export interface KolamLayout {
  lattice: Lattice;
  groups: Int32Array[];
  /** Pixels per plane unit, and the grid's centre. */
  unit: number;
  cx: number;
  cy: number;
  /** x y per dot, in pixels. */
  dots: Float64Array;
}

/** Puts a lattice on the page: `unit` pixels to a dot step, centred on `cx`, `cy`. */
export function layLattice(
  lattice: Lattice,
  symmetry: KolamSymmetry,
  unit: number,
  cx: number,
  cy: number,
): KolamLayout {
  const dots: number[] = [];
  lattice.present.forEach((here, cell) => {
    if (!here) return;
    const [x, y] = lattice.place(
      (cell % lattice.cols) + 0.5,
      Math.floor(cell / lattice.cols) + 0.5,
    );
    dots.push(cx + x * unit, cy + y * unit);
  });
  return {
    lattice,
    groups: sideGroups(lattice, symmetry),
    unit,
    cx,
    cy,
    dots: Float64Array.from(dots),
  };
}

/** One loop of the line: its curve pieces in order, each a cubic of four points in pixels. */
export interface KolamLoop {
  /** x0 y0 x1 y1 x2 y2 x3 y3 per piece. */
  curves: Float64Array;
  /** Length along the loop at the start of each piece, then the whole length. */
  at: Float64Array;
  total: number;
  /** The lattice piece each step draws, for spotting what a weave changed. */
  pieces: Int32Array;
  /** Where along the loop the drawing starts. */
  start: number;
}

/** A point on a cubic whose eight numbers start at `o`, `t` of the way along. */
export function pointOn(c: ArrayLike<number>, o: number, t: number): [number, number] {
  const u = 1 - t;
  const share = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  const sum = (axis: number) =>
    share.reduce((total, part, k) => total + part * (c[o + k * 2 + axis] ?? 0), 0);
  return [sum(0), sum(1)];
}

const cubicLength = (c: ArrayLike<number>, o: number) => {
  let length = 0;
  let [px, py] = [c[o] ?? 0, c[o + 1] ?? 0];
  for (let i = 1; i <= 10; i += 1) {
    const [x, y] = pointOn(c, o, i / 10);
    length += Math.hypot(x - px, y - py);
    [px, py] = [x, y];
  }
  return length;
};

/** The part of a cubic from t0 to t1, as eight numbers. */
function subCurve(c: ArrayLike<number>, o: number, t0: number, t1: number): number[] {
  type Point = [number, number];
  let p = [0, 2, 4, 6].map((k): Point => [c[o + k] ?? 0, c[o + k + 1] ?? 0]);
  // de Casteljau: the part after t.
  const after = ([a, b, d, e]: Point[], t: number): Point[] => {
    const lerp = (from: Point, to: Point): Point => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
    ];
    if (!a || !b || !d || !e) return [];
    const [ab, bd, de] = [lerp(a, b), lerp(b, d), lerp(d, e)];
    const right = lerp(bd, de);
    return [lerp(lerp(ab, bd), right), right, de, e];
  };
  if (t1 < 1) p = after([...p].reverse(), 1 - t1).reverse();
  if (t0 > 0) p = after(p, t0 / t1);
  return p.flat();
}

/**
 * The loops of a mirror layout as smooth curves. Where the line crosses it passes the middle of
 * the side diagonally; where it bounces it turns round the dot inside the side, along the side
 * when `curve` is 0, round, and to a point, like a petal, when it is 1.
 */
export function drawLoops(
  layout: KolamLayout,
  mirrors: Uint8Array,
  curve: number,
  random: () => number,
): KolamLoop[] {
  const { lattice, unit, cx, cy } = layout;
  // Pointed turns reach further towards the mirror and leave it at an angle, so two arcs meet in
  // a petal's tip; they stay bowed, so a pointed design still reads as curves.
  const inset = 0.28 - 0.16 * curve;
  const reach = 0.39 + 0.08 * curve;
  const lean = 0.55 * curve;
  const toPx = (x: number, y: number): [number, number] => {
    const [px, py] = lattice.place(x, y);
    return [cx + px * unit, cy + py * unit];
  };
  return traceLoops(lattice, mirrors).map((loop) => {
    const curves = new Float64Array(loop.length * 8);
    const at = new Float64Array(loop.length + 1);
    const pieces = new Int32Array(loop.length);
    loop.forEach((step, index) => {
      const piece = step >> 1;
      const entry = step & 1;
      const cell = piece >> 2;
      const dx = (cell % lattice.cols) + 0.5;
      const dy = Math.floor(cell / lattice.cols) + 0.5;
      const from = lattice.endSide[piece * 2 + entry] ?? 0;
      const to = lattice.endSide[piece * 2 + 1 - entry] ?? 0;
      const [fx, fy] = [lattice.sideX[from] ?? 0, lattice.sideY[from] ?? 0];
      const [tx, ty] = [lattice.sideX[to] ?? 0, lattice.sideY[to] ?? 0];
      const chord = Math.hypot(tx - fx, ty - fy) || 1;
      const [dirX, dirY] = [(tx - fx) / chord, (ty - fy) / chord];
      const end = (side: number, mx: number, my: number) => {
        if (mirrors[side] !== 1) return { x: mx, y: my, tx: dirX, ty: dirY };
        let ax = lattice.upright[side] ? 0 : 1;
        let ay = 1 - ax;
        if (ax * dirX + ay * dirY < 0) [ax, ay] = [-ax, -ay];
        const bx = ax + (dirX - ax) * lean;
        const by = ay + (dirY - ay) * lean;
        const bl = Math.hypot(bx, by) || 1;
        return { x: mx + (dx - mx) * inset, y: my + (dy - my) * inset, tx: bx / bl, ty: by / bl };
      };
      const a = end(from, fx, fy);
      const b = end(to, tx, ty);
      const h = Math.hypot(b.x - a.x, b.y - a.y) * reach;
      curves.set(
        [
          toPx(a.x, a.y),
          toPx(a.x + a.tx * h, a.y + a.ty * h),
          toPx(b.x - b.tx * h, b.y - b.ty * h),
          toPx(b.x, b.y),
        ].flat(),
        index * 8,
      );
      at[index + 1] = (at[index] ?? 0) + cubicLength(curves, index * 8);
      pieces[index] = piece;
    });
    const total = at[loop.length] ?? 0;
    return { curves, at, total, pieces, start: random() * total };
  });
}

/** Where a path is drawn: a canvas or a `Path2D`. */
type Pen = Pick<CanvasPath, "moveTo" | "bezierCurveTo">;

/** The stretches of a loop between two distances, which may wrap past its start. */
function spans(from: number, to: number, total: number): [number, number][] {
  if (total <= 0 || to <= from) return [];
  if (to - from >= total) return [[0, total]];
  const a = ((from % total) + total) % total;
  const b = a + (to - from);
  return b <= total
    ? [[a, b]]
    : [
        [a, total],
        [0, b - total],
      ];
}

/**
 * Draws the stretch of a loop from one distance along it to another. `penOf` gives the path each
 * piece goes on, by its place in the loop, or nothing to leave it out.
 */
export function drawStretch(
  loop: KolamLoop,
  from: number,
  to: number,
  penOf: (index: number) => Pen | undefined,
): void {
  const { at, curves, pieces, total } = loop;
  for (const [a, b] of spans(from, to, total)) {
    // The first piece that ends after a.
    let [low, high] = [0, pieces.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((at[middle + 1] ?? 0) <= a) low = middle + 1;
      else high = middle;
    }
    let joined: Pen | undefined;
    for (let i = low; i < pieces.length && (at[i] ?? 0) < b; i += 1) {
      const pen = penOf(i);
      const s = at[i] ?? 0;
      const span = (at[i + 1] ?? 0) - s || 1;
      const t0 = Math.max(0, (a - s) / span);
      const t1 = Math.min(1, (b - s) / span);
      if (!pen || t1 <= t0) {
        joined = undefined;
        continue;
      }
      const c =
        t0 === 0 && t1 === 1 ? curves.subarray(i * 8, i * 8 + 8) : subCurve(curves, i * 8, t0, t1);
      if (joined !== pen || t0 > 0) pen.moveTo(c[0] ?? 0, c[1] ?? 0);
      pen.bezierCurveTo(c[2] ?? 0, c[3] ?? 0, c[4] ?? 0, c[5] ?? 0, c[6] ?? 0, c[7] ?? 0);
      joined = t1 === 1 ? pen : undefined;
    }
  }
}

/** A whole kolam ready to draw: where its dots are, and each loop of its line. */
export interface Kolam {
  dots: Float64Array;
  loops: KolamLoop[];
}

/**
 * The kolam a seed gives on a square grid of `cols` × `rows` dots, or on a diamond `cols` dot
 * steps across, centred on `cx`, `cy` with `unit` pixels to a dot step.
 */
export function makeKolam({
  cols,
  rows = cols,
  grid = "square",
  symmetry = "four-way",
  loops = 1,
  curve = 0,
  seed,
  unit,
  cx = 0,
  cy = 0,
}: {
  cols: number;
  rows?: number;
  grid?: KolamGrid;
  symmetry?: KolamSymmetry;
  loops?: number;
  curve?: number;
  seed: number;
  unit: number;
  cx?: number;
  cy?: number;
}): Kolam {
  const lattice = grid === "diamond" ? diamondLattice(cols, rows) : squareLattice(cols, rows);
  const layout = layLattice(lattice, symmetry, unit, cx, cy);
  const mirrors = designMirrors(lattice, layout.groups, loops, seed);
  return { dots: layout.dots, loops: drawLoops(layout, mirrors, curve, kolamRandom(seed + 1)) };
}

/** A loop as the `d` of an SVG path. */
export function loopPath({ curves }: KolamLoop): string {
  const n = (index: number) => (curves[index] ?? 0).toFixed(2);
  let d = `M${n(0)} ${n(1)}`;
  for (let i = 0; i < curves.length; i += 8)
    d += `C${[2, 3, 4, 5, 6, 7].map((k) => n(i + k)).join(" ")}`;
  return `${d}Z`;
}
