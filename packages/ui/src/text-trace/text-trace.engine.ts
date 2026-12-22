// Finds the corners of a letter, for the points a dashed outline marks. The browser gives no
// outline of a glyph, so the letter is drawn large on a canvas, its edges are walked, and a corner
// is where the edge turns sharply. Loaded only for the dashed line.

const size = 180;
const pad = 60;
const found = new Map<string, [number, number][]>();

/** Walks each edge of the drawn letter once, as points in the canvas's own pixels. */
function edges(solid: (x: number, y: number) => boolean, width: number, height: number) {
  const loops: [number, number][][] = [];
  const seen = new Set<number>();
  // Right, down, left, up: the ink is always on the right of the way.
  const ways = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const;
  for (let y = 1; y < height; y += 1) {
    for (let x = 1; x < width; x += 1) {
      if (!solid(x, y) || solid(x, y - 1) || seen.has(y * width + x)) continue;
      const loop: [number, number][] = [];
      let [px, py, way] = [x, y, 0];
      do {
        loop.push([px, py]);
        if (way === 0) seen.add(py * width + px);
        // The two pixels ahead decide whether it turns left, goes on or turns right.
        const [dx, dy] = ways[way] as readonly [number, number];
        px += dx;
        py += dy;
        const ahead = (side: number) => {
          const [sx, sy] = ways[(way + side) % 4] as readonly [number, number];
          return solid(px + (dx + sx - 1) / 2, py + (dy + sy - 1) / 2);
        };
        if (ahead(3)) way = (way + 3) % 4;
        else if (!ahead(1)) way = (way + 1) % 4;
      } while ((px !== x || py !== y || way !== 0) && loop.length < 20000);
      loops.push(loop);
    }
  }
  return loops;
}

/** The sharp turns of one edge: where the way in and the way out differ by 35 degrees or more. */
function cornersOf(loop: [number, number][]): [number, number][] {
  const reach = 13;
  const count = loop.length;
  if (count < reach * 4) return [];
  // The edge runs in pixel steps, so it is smoothed before its turns are measured.
  const near = 4;
  const smooth = loop.map((_, at) => {
    let [x, y] = [0, 0];
    for (let step = -near; step <= near; step += 1) {
      const point = loop[(at + step + count) % count] as [number, number];
      x += point[0];
      y += point[1];
    }
    return [x / (near * 2 + 1), y / (near * 2 + 1)] as [number, number];
  });
  const turns = smooth.map(([x, y], at) => {
    const [ax, ay] = smooth[(at - reach + count) % count] as [number, number];
    const [bx, by] = smooth[(at + reach) % count] as [number, number];
    return Math.abs(
      Math.atan2(
        (x - ax) * (by - y) - (y - ay) * (bx - x),
        (x - ax) * (bx - x) + (y - ay) * (by - y),
      ),
    );
  });
  const corners: [number, number][] = [];
  turns.forEach((turn, at) => {
    if (turn < 0.62) return;
    for (let step = 1; step <= reach; step += 1) {
      if ((turns[(at + step) % count] as number) > turn) return;
      if ((turns[(at - step + count) % count] as number) >= turn) return;
    }
    corners.push(loop[at] as [number, number]);
  });
  return corners;
}

/** Where a letter's corners are, in em from its start on the baseline. */
export function letterCorners(letter: string, element: Element): [number, number][] {
  const { fontStyle, fontWeight, fontFamily } = getComputedStyle(element);
  const font = `${fontStyle} ${fontWeight} ${size}px ${fontFamily}`;
  const key = `${letter} ${font}`;
  const known = found.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return [];
  pen.font = font;
  const width = Math.ceil(pen.measureText(letter).width) + pad * 2;
  const height = Math.round(size * 1.6);
  canvas.width = width;
  canvas.height = height;
  pen.font = font;
  const base = Math.round(size * 1.15);
  pen.fillText(letter, pad, base);
  const { data } = pen.getImageData(0, 0, width, height);
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && (data[(y * width + x) * 4 + 3] ?? 0) > 127;
  const corners = edges(solid, width, height)
    .flatMap(cornersOf)
    .map(([x, y]): [number, number] => [(x - pad) / size, (y - base) / size]);
  found.set(key, corners);
  return corners;
}
