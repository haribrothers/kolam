// A kolam is drawn on a grid of dots: a line runs between them, crosses itself in the gap between
// two neighbours and turns back where there is none. These two rules are all it takes to draw one
// from its dots.

type Side = "top" | "right" | "bottom" | "left";

const sides: Record<Side, { x: number; y: number; across: Side }> = {
  top: { x: 0, y: -1, across: "bottom" },
  right: { x: 1, y: 0, across: "left" },
  bottom: { x: 0, y: 1, across: "top" },
  left: { x: -1, y: 0, across: "right" },
};
const corners: [Side, Side][] = [
  ["top", "right"],
  ["right", "bottom"],
  ["bottom", "left"],
  ["left", "top"],
];

/** How far a line passes a dot: half a cell where it crosses, a little more where it turns. */
const near = 0.5;
const far = 0.58;
/** How long a curve holds on to its direction, which makes the turns round. */
const hold = 0.3;

export interface Dot {
  x: number;
  y: number;
}

export interface KolamDrawing {
  dots: Dot[];
  /** Each closed line, as an SVG path on a grid whose cells are one unit wide. */
  lines: string[];
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/** Draws the kolam of a pattern of dots, written as rows of `o` for a dot and a space for none. */
export function drawKolam(rows: readonly string[]): KolamDrawing {
  const has = (x: number, y: number) => rows[y]?.[x] === "o";
  const dots: Dot[] = rows.flatMap((row, y) =>
    [...row].flatMap((cell, x) => (cell === "o" ? [{ x, y }] : [])),
  );
  const drawn = new Set<string>();
  // The corner of a dot between two sides, whichever way the line takes it.
  const cornerKey = ({ x, y }: Dot, from: Side, to: Side) => `${x} ${y} ${[from, to].sort()}`;

  const lines: string[] = [];
  for (const start of dots) {
    for (const [first, second] of corners) {
      let dot = start;
      let from = first;
      let to = second;
      if (drawn.has(cornerKey(dot, from, to))) continue;
      let path = "";
      while (!drawn.has(cornerKey(dot, from, to))) {
        drawn.add(cornerKey(dot, from, to));
        const a = sides[from];
        const b = sides[to];
        const crossesIn = has(dot.x + a.x, dot.y + a.y);
        const crossesOut = has(dot.x + b.x, dot.y + b.y);
        const reachIn = crossesIn ? near : far;
        const reachOut = crossesOut ? near : far;
        const begin = { x: dot.x + a.x * reachIn, y: dot.y + a.y * reachIn };
        const end = { x: dot.x + b.x * reachOut, y: dot.y + b.y * reachOut };
        // From one side to the next the line goes against `from` and along `to`. Where it crosses
        // it does both at once, and where it turns it runs along the edge.
        const goIn = crossesIn ? { x: b.x - a.x, y: b.y - a.y } : { x: b.x, y: b.y };
        const goOut = crossesOut ? { x: b.x - a.x, y: b.y - a.y } : { x: -a.x, y: -a.y };
        const holdIn = crossesIn ? hold * Math.SQRT1_2 : hold;
        const holdOut = crossesOut ? hold * Math.SQRT1_2 : hold;
        if (!path) path = `M${round(begin.x)} ${round(begin.y)}`;
        path += `C${round(begin.x + goIn.x * holdIn)} ${round(begin.y + goIn.y * holdIn)} ${round(end.x - goOut.x * holdOut)} ${round(end.y - goOut.y * holdOut)} ${round(end.x)} ${round(end.y)}`;
        if (crossesOut) {
          // On to the neighbour, in the same direction: it leaves by the side it was heading for.
          dot = { x: dot.x + b.x, y: dot.y + b.y };
          to = sides[from].across;
          from = b.across;
        } else {
          // Around the same dot.
          const next = sides[from].across;
          from = to;
          to = next;
        }
      }
      lines.push(`${path}Z`);
    }
  }
  return { dots, lines };
}
