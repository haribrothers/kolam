// The liquid pill: a body whose two edges are springs of their own, and drops that leave one link
// and join the next. Where they come near each other they run together. Their outline is traced as
// one path and cuts the light copy of the row, so the words stay as sharp as the page's own.
import { readSpringToken, tokenMs } from "../../system/spring-curve";

/** Where the pill is on the row, in px from its left side. */
export interface PillPlace {
  left: number;
  right: number;
}

export interface Gooey {
  /** Flows to a link. `jump` puts it there at once. */
  aim(place: PillPlace, jump: boolean): void;
  /** Breaks what is left at `from` into drops that flow to the link at `to`. */
  pour(from: PillPlace, to: PillPlace): void;
  stop(): void;
}

interface Drop {
  /** Seconds before it leaves, and how far along its way it is. */
  wait: number;
  at: number;
  from: number;
  to: number;
  size: number;
  /** How far it strays from the middle of the row on its way. */
  stray: number;
}

/** The size of the grid the outline is traced on, in px. */
const cell = 3;
/** How near two shapes are when they start to run together, in px. */
const melt = 9;

/** The joined outline of a distance field, as SVG path data: every loop where it crosses 0. */
export const outline = (
  field: (x: number, y: number) => number,
  [left, top, right, bottom]: readonly [number, number, number, number],
): string => {
  const across = Math.max(1, Math.ceil((right - left) / cell));
  const down = Math.max(1, Math.ceil((bottom - top) / cell));
  const wide = across + 1;
  const values = new Float32Array(wide * (down + 1));
  for (let row = 0; row <= down; row++)
    for (let col = 0; col <= across; col++) {
      // The rim of the grid is always outside, so every loop closes.
      const rim = row === 0 || col === 0 || row === down || col === across;
      const value = field(left + col * cell, top + row * cell);
      values[row * wide + col] = rim ? Math.max(0.01, value) : value;
    }
  // Each cell the outline crosses joins two of its sides. A side is known by its number: the one
  // along the top of a cell, or the one down its left.
  const next = new Map<number, number>();
  const topSide = (col: number, row: number) => (row * wide + col) * 2;
  const leftSide = (col: number, row: number) => (row * wide + col) * 2 + 1;
  for (let row = 0; row < down; row++)
    for (let col = 0; col < across; col++) {
      const at = row * wide + col;
      const corners = [values[at], values[at + 1], values[at + wide + 1], values[at + wide]];
      const inside = corners.map((value) => (value as number) < 0);
      if (inside.every(Boolean) || !inside.some(Boolean)) continue;
      const sides = [
        topSide(col, row),
        leftSide(col + 1, row),
        topSide(col, row + 1),
        leftSide(col, row),
      ];
      // Round the cell from corner to corner: where it leaves the shape one line ends, and where
      // it comes back in the next one starts.
      const outs: number[] = [];
      const ins: number[] = [];
      for (let i = 0; i < 4; i++) {
        if (inside[i] && !inside[(i + 1) % 4]) outs.push(i);
        if (!inside[i] && inside[(i + 1) % 4]) ins.push(i);
      }
      for (const out of outs) {
        // The way back in that comes next round the cell.
        const back = [...ins].sort((a, b) => ((a - out + 4) % 4) - ((b - out + 4) % 4))[0];
        next.set(sides[out] as number, sides[back as number] as number);
      }
    }
  const point = (side: number) => {
    const at = side >> 1;
    const [col, row] = [at % wide, Math.floor(at / wide)];
    const upright = side % 2 === 1;
    const a = values[at] as number;
    const b = values[upright ? at + wide : at + 1] as number;
    const share = a / (a - b);
    const x = left + (col + (upright ? 0 : share)) * cell;
    const y = top + (row + (upright ? share : 0)) * cell;
    return [x, y] as const;
  };
  let path = "";
  while (next.size) {
    const loop: (readonly [number, number])[] = [];
    let side = next.keys().next().value as number;
    while (next.has(side)) {
      const to = next.get(side) as number;
      next.delete(side);
      loop.push(point(side));
      side = to;
    }
    if (loop.length < 3) continue;
    // Through the middle of each step, so the outline is a curve and not a chain of lines.
    const middle = (i: number) => {
      const [a, b] = [loop[i % loop.length], loop[(i + 1) % loop.length]] as const;
      return `${(((a?.[0] ?? 0) + (b?.[0] ?? 0)) / 2).toFixed(2)} ${(((a?.[1] ?? 0) + (b?.[1] ?? 0)) / 2).toFixed(2)}`;
    };
    path += `M${middle(0)}`;
    for (let i = 1; i <= loop.length; i++) {
      const [x, y] = loop[i % loop.length] as readonly [number, number];
      path += `Q${x.toFixed(2)} ${y.toFixed(2)} ${middle(i)}`;
    }
    path += "Z";
  }
  return path;
};

/** Two shapes as one, run together where they are nearer than `melt`. */
const join = (a: number, b: number) => {
  const near = Math.max(melt - Math.abs(a - b), 0) / melt;
  return Math.min(a, b) - (near * near * melt) / 4;
};

/** Runs the liquid pill on `pill`, the light copy of the row. */
export const createGooey = (
  pill: HTMLElement,
  settings: () => { drops: number; bounce: number },
): Gooey => {
  let body: (PillPlace & { vl: number; vr: number }) | undefined;
  let target: PillPlace = { left: 0, right: 0 };
  let source: (PillPlace & { full: number }) | undefined;
  let drops: Drop[] = [];
  /** How far the body has filled, 0 to 1: it fills as the drops reach it. */
  let full = 1;
  let filling = false;
  let [frame, last] = [0, 0];

  const rest = () => {
    pill.style.clipPath = `inset(0 ${pill.offsetWidth - target.right}px 0 ${target.left}px round 9999px)`;
    pill.removeAttribute("data-flowing");
  };

  const draw = () => {
    if (!body) return;
    const high = pill.offsetHeight;
    const middle = high / 2;
    // It swings past its link, but never past the end of the row, where it is pressed flat.
    const left = Math.max(0, body.left);
    const right = Math.min(pill.offsetWidth, body.right);
    const width = Math.max(2, right - left);
    const usual = Math.max(2, target.right - target.left);
    // It has only so much in it: drawn out, it gets thinner.
    const thin = Math.min(1, Math.max(0.34, (usual / width) ** 0.75));
    const centre = (left + right) / 2;
    const half = { x: (width / 2) * (0.35 + 0.65 * full), y: middle * thin * (0.3 + 0.7 * full) };
    const capsule = (x: number, y: number, cx: number, hx: number, hy: number) => {
      const flat = Math.max(0, hx - hy);
      return Math.hypot(Math.max(0, Math.abs(x - cx) - flat), y - middle) - hy;
    };
    const live = drops
      .filter((drop) => drop.wait <= 0 && drop.at < 1)
      .map((drop) => {
        const eased = drop.at < 0.5 ? 2 * drop.at ** 2 : 1 - (2 - 2 * drop.at) ** 2 / 2;
        // Long while it is fast, as a drop is.
        const speed = Math.sin(drop.at * Math.PI);
        return {
          x: drop.from + (drop.to - drop.from) * eased,
          y: middle + drop.stray * speed * middle,
          size: drop.size * high * (0.75 + 0.25 * (1 - speed)),
          long: 1 + 0.5 * speed,
        };
      });
    const old = source;
    const field = (x: number, y: number) => {
      let far = full > 0.02 ? capsule(x, y, centre, half.x, half.y) : 999;
      if (old && old.full > 0.02) {
        const hx = ((old.right - old.left) / 2) * old.full;
        far = join(
          far,
          capsule(x, y, (old.left + old.right) / 2, hx, middle * Math.sqrt(old.full)),
        );
      }
      for (const drop of live) {
        const dx = (x - drop.x) / drop.long;
        far = join(far, Math.hypot(dx, y - drop.y) - drop.size);
      }
      return far;
    };
    const reach = [body.left, body.right, ...(old ? [old.left, old.right] : [])];
    for (const drop of live) reach.push(drop.x - drop.size * 2, drop.x + drop.size * 2);
    const path = outline(field, [
      Math.min(...reach) - 2 * cell,
      -2 * cell,
      Math.max(...reach) + 2 * cell,
      high + 2 * cell,
    ]);
    pill.style.clipPath = path ? `path("${path}")` : "inset(50%)";
  };

  const step = (now: number) => {
    const seconds = last ? Math.min(0.034, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!body) return;
    const { bounce } = settings();
    const [stiffness, damping] = readSpringToken(pill, "--spring-snappy", [500, 32]);
    const loose = damping * (1.15 - 0.6 * bounce);
    // The edge that goes first is the stiffer one, so the body is drawn out between the two.
    const forward = target.left + target.right > body.left + body.right;
    const pull = (edge: "left" | "right", speed: "vl" | "vr", leads: boolean) => {
      if (!body) return;
      const stiff = stiffness * (leads ? 1 : 0.42);
      const drag = loose * (leads ? 1 : 0.72);
      for (let i = 0; i < 4; i++) {
        body[speed] += ((target[edge] - body[edge]) * stiff - body[speed] * drag) * (seconds / 4);
        body[edge] += body[speed] * (seconds / 4);
      }
    };
    pull("left", "vl", !forward);
    pull("right", "vr", forward);
    const travel = tokenMs(pill, "--duration-slower", 480) / 1000;
    if (source) {
      source.full = Math.max(0, source.full - seconds / (travel * 0.45));
      if (source.full <= 0.02) source = undefined;
    }
    let landed = 0;
    for (const drop of drops) {
      if (drop.wait > 0) drop.wait -= seconds;
      else {
        drop.at = Math.min(1, drop.at + seconds / travel);
        if (drop.at === 1) landed++;
      }
    }
    if (filling) {
      const most = drops.length ? landed / drops.length : 1;
      full += (Math.max(0.12, most) - full) * (1 - Math.exp(-seconds * 16));
      if (most === 1 && full > 0.99) {
        full = 1;
        filling = false;
      }
    }
    if (landed === drops.length) drops = [];
    const still =
      Math.abs(body.left - target.left) + Math.abs(body.right - target.right) < 0.3 &&
      Math.abs(body.vl) + Math.abs(body.vr) < 6;
    if (still && !source && !drops.length && !filling) {
      Object.assign(body, target, { vl: 0, vr: 0 });
      [frame, last] = [0, 0];
      rest();
      return;
    }
    draw();
    frame = requestAnimationFrame(step);
  };
  const wake = () => {
    pill.setAttribute("data-flowing", "");
    if (!frame) frame = requestAnimationFrame(step);
  };

  return {
    aim(place, jump) {
      target = place;
      if (jump || !body) {
        cancelAnimationFrame(frame);
        [frame, last, drops, source, full, filling] = [0, 0, [], undefined, 1, false];
        body = { ...place, vl: 0, vr: 0 };
        rest();
      } else if (Math.abs(body.left - place.left) + Math.abs(body.right - place.right) > 0.5)
        wake();
    },
    pour(from, to) {
      const count = settings().drops;
      if (!body) return;
      target = to;
      if (!count) return wake();
      const wide = from.right - from.left;
      const goal = target.right - target.left;
      const forward = target.left > from.left;
      // The pill itself is what breaks when it is still at the old link.
      const whole = Math.abs(body.left - from.left) < wide / 2;
      if (whole) {
        body = { ...target, vl: 0, vr: 0 };
        full = 0.02;
        filling = true;
      }
      source = { ...from, full: whole ? 1 : 0.55 };
      drops = Array.from({ length: count }, (_, i) => {
        // The drops nearest the new link leave first.
        const place = (i + 0.5) / count;
        const wave = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
        const along = forward ? 1 - place : place;
        return {
          wait: place * 0.2 + wave * 0.04,
          at: 0,
          from: from.left + wide * (0.15 + 0.7 * along),
          to: target.left + goal * (0.2 + 0.6 * along),
          size: (0.13 + 0.12 * wave) * Math.min(1.25, Math.sqrt(9 / count)),
          stray: (i % 2 ? 0.45 : -0.45) * (0.4 + 0.6 * wave),
        };
      });
      wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      pill.style.removeProperty("clip-path");
      pill.removeAttribute("data-flowing");
    },
  };
};
