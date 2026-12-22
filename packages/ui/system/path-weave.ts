// Where a path crosses itself, and which strand passes over at each crossing, so text on it can be
// woven: the strand on top covers the one below instead of the letters running into each other. The
// registry build inlines what an effect uses.

/** A place, as x and y. */
export type WeavePoint = readonly [number, number];

/** What is needed of an SVG path to weave it. */
export type WeaveWay = {
  getTotalLength(): number;
  getPointAtLength(at: number): { x: number; y: number };
};

/** A path at the size it is drawn, and how it is woven. */
export type Weave = {
  /** The path again at that size, drawn evenly, so every stretch of it measures the same. */
  path: string;
  length: number;
  overs: Over[];
  /** Where its second loop starts, when it is two loops drawn one after the other. */
  second?: number;
};

/** A stretch of the path that passes over another. */
export type Over = {
  /** The stretch itself, and a hair longer so its band joins the rest without a seam. */
  cut: string;
  band: string;
  /** The stretch with room for whole letters at its ends: where it starts, and how long it is. */
  line: string;
  from: number;
  length: number;
};

/** Where a spot is within a round of some length, however far it has gone either way. */
export const withinRound = (spot: number, round: number) => ((spot % round) + round) % round;

/** How many steps the path is looked at in, to find where it crosses. */
export const weaveSamples = 280;

/** Every place the path crosses itself, as how far along it each of the two visits is. */
export const crossingsOf = (
  at: (spot: number) => WeavePoint,
  length: number,
  closed: boolean,
  near: number,
) => {
  const step = length / weaveSamples;
  // Begun part way into a step, so a crossing at the path's very start is not missed.
  const spots = Array.from(
    { length: weaveSamples + (closed ? 1 : 0) },
    (_, i) => (i + 0.37) * step,
  );
  const points = spots.map(at);
  const found: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i += 1)
    for (let j = i + 2; j < points.length - 1; j += 1) {
      const [a, b, c, d] = [points[i], points[i + 1], points[j], points[j + 1]] as [
        WeavePoint,
        WeavePoint,
        WeavePoint,
        WeavePoint,
      ];
      const [bx, by, dx, dy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
      const [x, y] = [c[0] - a[0], c[1] - a[1]];
      const flat = bx * dy - by * dx;
      const one = (x * dy - y * dx) / flat;
      const two = (x * by - y * bx) / flat;
      if (!(one >= 0 && one < 1 && two >= 0 && two < 1)) continue;
      const pair: [number, number] = [(i + 0.37 + one) * step, (j + 0.37 + two) * step];
      const apart = pair[1] - pair[0];
      // A tight corner is not a crossing.
      if (Math.min(apart, closed ? length - apart : apart) < near) continue;
      found.push(pair);
    }
  return found;
};

/**
 * Whether a closed path is two loops drawn one after the other: half way along it is back at its
 * start, and turns there from one loop onto the other.
 */
export const isTwoLoops = (at: (spot: number) => WeavePoint, length: number, size: number) => {
  const half = length / 2;
  const go = size * 0.2;
  const [x, y] = at(half);
  const [sx, sy] = at(0);
  if (Math.hypot(sx - x, sy - y) > size * 0.05) return false;
  // Straight on from the end of the loop is its own start, not what comes next on the path.
  const [bx, by] = at(half - go);
  const same = ([px, py]: WeavePoint) => (x - bx) * (px - x) + (y - by) * (py - y);
  return same(at(go)) > same(at(half + go));
};

/** The points of a path moved and scaled, and how far along each one is as it is drawn. */
export const layPath = (way: WeaveWay, scale: number, [left, top]: WeavePoint) => {
  const whole = way.getTotalLength();
  const points: WeavePoint[] = [];
  const lengths: number[] = [];
  for (let i = 0; i <= 1200; i += 1) {
    const { x, y } = way.getPointAtLength((whole * i) / 1200);
    const [px, py] = [(x - left) * scale, (y - top) * scale];
    const last = points.at(-1) ?? [px, py];
    lengths.push((lengths.at(-1) ?? 0) + Math.hypot(px - last[0], py - last[1]));
    points.push([px, py]);
  }
  const length = lengths.at(-1) ?? 0;
  return {
    length,
    point: (spot: number): WeavePoint => {
      const high = Math.max(
        1,
        lengths.findIndex((far) => far >= spot),
      );
      const [from = 0, to = 0] = [lengths[high - 1], lengths[high]];
      const share = to > from ? (spot - from) / (to - from) : 0;
      const [a, b] = [points[high - 1], points[high]] as [WeavePoint, WeavePoint];
      return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    },
  };
};

/**
 * Lays a path out in px, `scale` times its own size from `corner`, and finds the stretches that
 * pass over: over and under in turn along it, as a kolam line goes. `size` is the font size, `band`
 * how wide a strand is and `gap` the space left at each side of the one on top.
 */
export const weave = (
  way: WeaveWay,
  {
    scale,
    corner,
    size,
    band,
    gap,
  }: Record<"scale" | "size" | "band" | "gap", number> & {
    corner: WeavePoint;
  },
): Weave => {
  const { length, point } = layPath(way, scale, corner);
  const far = (a: WeavePoint, b: WeavePoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const closed = far(point(0), point(length)) < size * 0.05;
  const at = (spot: number) =>
    point(closed ? withinRound(spot, length) : Math.min(length, Math.max(0, spot)));
  // A kolam of two loops comes back to its start half way and turns onto the other loop there. To
  // the eye that is a crossing too, of the loop just ended and begun with the one that follows.
  const second = closed && isTwoLoops(at, length, size) ? length / 2 : undefined;
  const meets = (spot: number) =>
    second && [0, second, length].some((place) => Math.abs(place - spot) < size * 0.5);
  const visits = crossingsOf(at, length, closed, size * 2)
    .filter(([one, two]) => !(meets(one) && meets(two)))
    .flatMap(([one, two], place) => [
      { spot: one, other: two, place },
      { spot: two, other: one, place },
    ])
    .sort((a, b) => a.spot - b.spot);
  const over = new Map<number, (typeof visits)[number]>();
  visits.forEach((visit, turn) => {
    // The first loop is on top where the two meet, at its start and its end; the second below.
    const place = second ? turn + (visit.spot > second ? 3 : 1) : turn;
    // Every crossing has one on top, even on a path where the turns do not work out.
    if (place % 2 === 0 || !over.has(visit.place)) over.set(visit.place, visit);
  });

  /** A smooth line along the path from one spot to another. */
  const line = (start: number, end: number, strand = at) => {
    const count = Math.ceil((end - start) / (size * 0.4));
    const step = (end - start) / count;
    const spot = (i: number) => strand(start + i * step);
    /** A handle: a third of a step on from one spot, along the line through its neighbours. */
    const pull = (i: number, way: number) => {
      const [[x, y], [ax, ay], [bx, by]] = [spot(i), spot(i - way), spot(i + way)];
      return [x + (bx - ax) / 6, y + (by - ay) / 6];
    };
    let path = `M${spot(0).join(" ")}`;
    for (let i = 0; i < count; i += 1)
      path += `C${[...pull(i, 1), ...pull(i + 1, -1), ...spot(i + 1)].map((value) => value.toFixed(2)).join(" ")}`;
    return path;
  };

  const step = size * 0.1;
  const clear = band + gap;
  /** How far each way until a strand is clear of the whole width of the one below it. */
  const reach = (
    strand: (go: number) => WeavePoint,
    under: (go: number) => WeavePoint,
    most: number,
  ) => {
    const below = Array.from({ length: 121 }, (_, i) => under((i / 10 - 6) * size));
    let go = 0;
    while (go < most && below.some((spot) => far(spot, strand(go)) <= clear)) go += step;
    return go;
  };
  const seam = size * 0.03;
  const room = size * 1.5;

  const overs = [...over.values()].map(({ spot, other }): Over => {
    // Never into the next crossing, where it may itself be the one below.
    const nearest = [...visits.map((visit) => visit.spot), ...(second ? [0, second] : [])]
      .map((place) => Math.abs(place - spot))
      .map((apart) => (closed ? Math.min(apart, length - apart) : apart))
      .filter((apart) => apart > 0);
    const most = Math.min(size * 5, Math.max(clear, Math.min(...nearest) - clear * 0.6));
    const below = (go: number) => at(other + go);
    const start = spot - reach((go) => at(spot - go), below, most);
    const end = spot + reach((go) => at(spot + go), below, most);
    const from = closed ? start - room : Math.max(0, start - room);
    const to = closed ? end + room : Math.min(length, end + room);
    return {
      cut: line(start, end),
      band: line(start - seam, end + seam),
      line: line(from, to),
      from,
      length: to - from,
    };
  });
  if (second) {
    const top = (go: number) => at(go < 0 ? second + go : go);
    const below = (go: number) => at(go < 0 ? go : second + go);
    const start = -reach((go) => top(-go), below, size * 5);
    const end = reach(top, below, size * 5);
    const shape = { cut: line(start, end, top), band: line(start - seam, end + seam, top) };
    // Its letters come from two places along the path: the end of the loop, and its start.
    const [last, first] = [room - start, end + room];
    overs.push(
      { ...shape, line: line(-last, 0, top), from: second - last, length: last },
      { ...shape, line: line(0, first, top), from: 0, length: first },
    );
  }
  return { path: line(0, length), length, overs, second };
};
