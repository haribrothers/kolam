// Draws the light on a card's edge on a 2D canvas. The edge is measured once for each size; every
// frame then strokes it in a cone of colour whose stops sit where the light is, so the light keeps
// an even pace round the corners too.
import {
  type BackgroundPainter,
  type BackgroundScene,
  canvasPainter,
  clamp,
  inkOf,
  mixRgb,
  type PainterMoment,
  type Rgb,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { EdgePointer, EdgeTraceLook } from "./styles";

type Scene = BackgroundScene<EdgeTraceLook>;

/** One place on the edge: where it is, which way is out, and its angle from the middle. */
interface Place {
  x: number;
  y: number;
  nx: number;
  ny: number;
  turn: number;
}
interface Edge {
  places: Place[];
  length: number;
  corner: number;
  width: number;
  height: number;
}

const round = Math.PI * 2;
/** How many layers the light inside the card is made of. */
const glowSteps = 18;
/** The share of a turn from 0 up to 1. */
const wrap = (share: number) => share - Math.floor(share);

/** The card's border as places about 3 px apart, clockwise from the start of its top side. */
const measureEdge = (width: number, height: number, asked: number, inset: number, rtl: boolean) => {
  const [w, h] = [width - inset * 2, height - inset * 2];
  const corner = clamp(asked - inset, 0, Math.min(w, h) / 2);
  const bend = (corner * Math.PI) / 2;
  const [across, down] = [w - corner * 2, h - corner * 2];
  const length = 2 * (across + down) + 4 * bend;
  const count = Math.max(24, Math.round(length / 3));
  const middle = [width / 2, height / 2] as const;
  // Each side and the corner after it: where it starts, which way it runs, and how long it is.
  const sides = [
    [inset + corner, inset, 1, 0, across],
    [width - inset, inset + corner, 0, 1, down],
    [width - inset - corner, height - inset, -1, 0, across],
    [inset, height - inset - corner, 0, -1, down],
  ] as const;
  const placeAt = (at: number): Place => {
    let left = at;
    for (const [x, y, dx, dy, long] of sides) {
      // Out is to the left of the way it runs.
      const [ox, oy] = [dy, -dx];
      if (left <= long) return done(x + dx * left, y + dy * left, ox, oy);
      left -= long;
      if (left <= bend) {
        const angle = corner > 0 ? left / corner : 0;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const [nx, ny] = [ox * c + dx * s, oy * c + dy * s];
        const [cx, cy] = [x + dx * long - ox * corner, y + dy * long - oy * corner];
        return done(cx + nx * corner, cy + ny * corner, nx, ny);
      }
      left -= bend;
    }
    return placeAt(0);
  };
  const done = (x: number, y: number, nx: number, ny: number): Place => {
    // Read from right to left, the light goes round the other way.
    const [px, ox] = rtl ? [width - x, -nx] : [x, nx];
    return {
      x: px,
      y,
      nx: ox,
      ny,
      turn: wrap(Math.atan2(y - middle[1], px - middle[0]) / round),
    };
  };
  return {
    places: Array.from({ length: count }, (_, index) => placeAt((index / count) * length)),
    length,
    corner,
    width,
    height,
  } satisfies Edge;
};

/** Smooth noise along the edge that joins up with itself: `cells` bumps a lap, -1 to 1. */
const bumps = (share: number, cells: number, salt: number) => {
  const at = wrap(share) * cells;
  const cell = Math.floor(at);
  const [a, b] = [scatter(cell % cells, salt), scatter((cell + 1) % cells, salt)];
  return (a + (b - a) * smooth(at - cell)) * 2 - 1;
};
/** The same noise as it changes in time, easing from one shape to the next `rate` times a second. */
const flowing = (share: number, cells: number, salt: number, time: number, rate: number) => {
  const at = time * rate;
  const step = Math.floor(at);
  const [a, b] = [bumps(share, cells, salt + step), bumps(share, cells, salt + step + 1)];
  return a + (b - a) * smooth(at - step);
};

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}
type Moment = PainterMoment & { sparks: Spark[]; owed: number; near: number; made: number };

export const createEdge = (
  canvas: HTMLCanvasElement,
  pointer: EdgePointer,
  room: number,
): BackgroundPainter<EdgeTraceLook> | undefined => {
  let edge: Edge | undefined;
  let light: Rgb = [0, 0, 0];
  let hot: Rgb = [0, 0, 0];
  /** How wide the card's border is, and so how thick the light on it is at least, in px. */
  let border = 0;
  let thick = 0;

  /** The place a share of the way round. */
  const placeOf = (share: number): Place => {
    const { places } = edge as Edge;
    const at = wrap(share) * places.length;
    const [a, b] = [places[Math.floor(at)], places[(Math.floor(at) + 1) % places.length]] as [
      Place,
      Place,
    ];
    const part = at - Math.floor(at);
    const mid = (from: number, to: number) => from + (to - from) * part;
    return { ...a, x: mid(a.x, b.x), y: mid(a.y, b.y), nx: mid(a.nx, b.nx), ny: mid(a.ny, b.ny) };
  };

  /** A cone of colour round the middle, as strong at each place on the edge as `glow` says. */
  const cone = (pen: CanvasRenderingContext2D, glow: (share: number) => number, whiter = 0) => {
    const { places, width, height } = edge as Edge;
    const paint = pen.createConicGradient(0, width / 2, height / 2);
    const steps = 90;
    const stops = Array.from({ length: steps }, (_, index) => {
      const at = Math.floor((index / steps) * places.length);
      const strength = clamp(glow(at / places.length), 0, 1);
      const ink = whiter > 0 ? mixRgb(light, hot, strength * whiter) : light;
      return [(places[at] as Place).turn, inkOf(ink, strength)] as const;
    }).sort((a, b) => a[0] - b[0]);
    const [first, last] = [stops[0], stops.at(-1)];
    if (first && last) {
      paint.addColorStop(0, first[1]);
      for (const [turn, ink] of stops) paint.addColorStop(turn, ink);
      paint.addColorStop(1, first[1]);
    }
    return paint;
  };

  /** Goes round the edge, `out` px off it at each place. */
  const line = (pen: CanvasRenderingContext2D, out?: (share: number) => number) => {
    const { places } = edge as Edge;
    pen.beginPath();
    for (const [index, { x, y, nx, ny }] of places.entries()) {
      const off = out ? out(index / places.length) : 0;
      pen.lineTo(x + nx * off, y + ny * off);
    }
    pen.closePath();
  };

  /** Keeps what follows inside the card, corners included. */
  const inside = (pen: CanvasRenderingContext2D) => {
    const { width, height, corner } = edge as Edge;
    pen.beginPath();
    pen.roundRect(0, 0, width, height, corner + 1);
    pen.clip();
  };

  const drawBeam = (pen: CanvasRenderingContext2D, look: EdgeTraceLook, head: number) => {
    const glow = (share: number) => {
      const behind = wrap(head - share);
      // A soft nose, then a tail that fades over its length.
      const nose = clamp((1 - behind) / 0.012, 0, 1);
      return behind < look.tail ? (1 - behind / look.tail) ** 1.8 : behind > 0.988 ? 1 - nose : 0;
    };
    pen.save();
    inside(pen);
    line(pen);
    pen.strokeStyle = cone(pen, glow);
    // Many thin layers, so the light falls away without a step in it.
    for (let step = 1; step <= glowSteps; step++) {
      pen.lineWidth = thick + step * 1.5;
      pen.globalAlpha = 0.004 + 0.05 * (1 - step / glowSteps) ** 1.6;
      pen.stroke();
    }
    pen.restore();
    line(pen);
    pen.lineWidth = thick;
    pen.strokeStyle = cone(pen, glow, 0.55);
    pen.stroke();
  };

  const drawElectric = (
    pen: CanvasRenderingContext2D,
    look: EdgeTraceLook,
    head: number,
    time: number,
    moment: Moment,
    still: boolean,
  ) => {
    const { length, places } = edge as Edge;
    /** How near the pointer each place is, 0 to 1. */
    const near = (share: number) => {
      if (moment.near < 0.01 || still) return 0;
      const place = places[Math.round(share * places.length) % places.length] as Place;
      const gap = Math.hypot(place.x - pointer.x, place.y - pointer.y);
      return moment.near * (1 - smooth(gap / 110));
    };
    const passing = (share: number) => {
      const gap = Math.abs(wrap(share - head + 0.5) - 0.5);
      return 1 - smooth(gap / 0.16);
    };
    // The noise eases to a new shape about once a second, so no place brightens three times in one.
    const strength = (share: number) =>
      clamp(
        0.3 + 0.22 * flowing(share, 9, 40, time, 0.9) + 0.6 * passing(share) + 0.65 * near(share),
        0.08,
        1,
      );
    const cells = Math.max(12, Math.round(length / 26));
    const strand = (salt: number, reach: number) => (share: number) => {
      const wide = flowing(share, cells, salt, time, 2.2);
      const fine = flowing(share, cells * 4, salt + 7, time, 4.5);
      const far = 1.1 + 2.4 * passing(share) + 5.5 * near(share);
      return (wide * 0.62 + fine * 0.38) * far * reach;
    };
    pen.lineJoin = "round";
    for (const [salt, reach, share] of [
      [11, 1, 1],
      [23, 1.5, 0.5],
    ] as const) {
      line(pen, strand(salt, reach));
      for (const [width, part] of [
        [9, 0.1],
        [4, 0.2],
      ] as const) {
        pen.lineWidth = look.thickness + width;
        pen.strokeStyle = cone(pen, (at) => strength(at) * part * share);
        pen.stroke();
      }
      pen.lineWidth = look.thickness * (share === 1 ? 0.9 : 0.6);
      pen.strokeStyle = cone(pen, (at) => strength(at) * share, 0.7);
      pen.stroke();
    }
    if (!look.sparks) return;
    pen.lineCap = "round";
    for (const { x, y, vx, vy, age, life } of moment.sparks) {
      const left = 1 - age / life;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x - vx * 0.045, y - vy * 0.045);
      pen.lineWidth = 0.6 + left;
      pen.strokeStyle = inkOf(mixRgb(light, hot, left * 0.6), smooth(left * 1.6));
      pen.stroke();
    }
  };

  /** A star with four points that curve in between them. */
  const star = (
    pen: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    turn: number,
  ) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.beginPath();
    pen.moveTo(0, -size);
    for (let point = 1; point <= 4; point++) {
      const angle = (point / 4) * round - round / 4;
      pen.quadraticCurveTo(0, 0, Math.cos(angle) * size, Math.sin(angle) * size);
    }
    pen.fill();
    pen.restore();
  };

  const drawStar = (
    pen: CanvasRenderingContext2D,
    look: EdgeTraceLook,
    head: number,
    time: number,
  ) => {
    // The edge itself holds a faint light behind the star.
    line(pen);
    pen.lineWidth = Math.max(1, look.thickness * 0.7);
    pen.strokeStyle = cone(
      pen,
      (share) => clamp(1 - wrap(head - share) / look.tail, 0, 1) ** 2 * 0.7,
    );
    pen.stroke();
    // Dust is left behind at an even pace; each speck drifts, turns over once or twice and goes.
    const perLap = 130;
    const lives = Math.floor(perLap * look.tail);
    const last = Math.floor(head * perLap);
    for (let index = last; index > last - lives; index--) {
      const age = (head * perLap - index) / lives;
      const from = placeOf(index / perLap);
      const [aside, along, size, phase] = [1, 2, 3, 4].map((salt) => scatter(index, salt)) as [
        number,
        number,
        number,
        number,
      ];
      const off = (aside * 2 - 1) * (1.5 + age * 9);
      const slip = (along * 2 - 1) * age * 6;
      const twinkle = 0.65 + 0.35 * Math.sin(round * (phase + age * 1.5));
      pen.fillStyle = inkOf(mixRgb(light, hot, 0.35 * size), (1 - age) ** 1.4 * twinkle);
      const [x, y] = [
        from.x + from.nx * off - from.ny * slip,
        from.y + from.ny * off + from.nx * slip,
      ];
      if (size > 0.8) star(pen, x, y, 3.4 * (1 - age * 0.6), phase);
      else {
        pen.beginPath();
        pen.arc(x, y, (0.45 + size * 0.9) * (1 - age * 0.5), 0, round);
        pen.fill();
      }
    }
    const { x, y } = placeOf(head);
    const beat = 0.5 + 0.5 * Math.sin(time * 3.4);
    const halo = pen.createRadialGradient(x, y, 0, x, y, 18);
    halo.addColorStop(0, inkOf(light, 0.5));
    halo.addColorStop(0.4, inkOf(light, 0.16));
    halo.addColorStop(1, inkOf(light, 0));
    pen.fillStyle = halo;
    pen.beginPath();
    pen.arc(x, y, 18, 0, round);
    pen.fill();
    pen.fillStyle = inkOf(light);
    star(pen, x, y, 8.5 + beat * 2, time * 0.5);
    pen.fillStyle = inkOf(hot);
    star(pen, x, y, 5 + beat, time * 0.5);
  };

  return canvasPainter<EdgeTraceLook, Moment>(canvas, {
    start: () => ({ time: 0, sparks: [], owed: 0, near: 0, made: 0 }),
    // At rest the light stands on the end of the top side.
    rest: ({ lap }) => lap * 0.24,
    colors: ({ color }) => [tokenColor(color), "var(--media-foreground)"],
    prepare({ width, height, rtl, settings, palette }) {
      const card = canvas.closest("[data-card=edge-trace]");
      const look = card ? getComputedStyle(card) : undefined;
      border = Number.parseFloat(look?.borderTopWidth ?? "") || 0;
      thick = Math.max(settings.thickness, border);
      edge = measureEdge(
        Math.max(1, width - (room - border) * 2),
        Math.max(1, height - (room - border) * 2),
        Number.parseFloat(look?.borderTopLeftRadius ?? "") || 0,
        thick / 2,
        rtl,
      );
      light = palette.colors[0] ?? light;
      // On a dark page the heart of the light goes white; on a light one it goes deeper.
      hot = palette.dark ? (palette.colors[1] ?? light) : mixRgb(light, palette.text, 0.25);
    },
    advance(seconds, { settings }, moment) {
      if (!edge || settings.style !== "electric") return;
      const close = 1 - Math.exp(-seconds * 7);
      moment.near += ((pointer.inside ? 1 : 0) - moment.near) * close;
      for (const spark of moment.sparks) {
        spark.age += seconds;
        spark.x += spark.vx * seconds;
        spark.y += spark.vy * seconds;
        spark.vx *= 1 - seconds * 2.4;
        spark.vy += 130 * seconds;
      }
      moment.sparks = moment.sparks.filter(({ age, life }) => age < life);
      if (!settings.sparks) return;
      moment.owed += seconds * (5 + moment.near * 9);
      while (moment.owed > 1) {
        moment.owed -= 1;
        const own = moment.made++;
        const [where, pace, lean, life] = [5, 6, 7, 8].map((salt) => scatter(own, salt)) as [
          number,
          number,
          number,
          number,
        ];
        let share = moment.time / settings.lap + (where - 0.5) * 0.12;
        // Near the pointer most sparks leave from the part of the edge that surges.
        if (moment.near > 0.4 && scatter(own, 9) < 0.7) {
          const gap = ({ x, y }: Place) => Math.hypot(x - pointer.x, y - pointer.y);
          const nearest = edge.places.reduce((best, one) => (gap(one) < gap(best) ? one : best));
          share = edge.places.indexOf(nearest) / edge.places.length + (where - 0.5) * 0.06;
        }
        const { x, y, nx, ny } = placeOf(share);
        const speed = 26 + pace * 60;
        const side = (lean - 0.5) * 60;
        moment.sparks.push({
          x,
          y,
          vx: nx * speed - ny * side,
          vy: ny * speed + nx * side,
          age: 0,
          life: 0.35 + life * 0.5,
        });
      }
    },
    paint(pen, scene: Scene, time, moment) {
      if (!edge || typeof pen.createConicGradient !== "function") return;
      const { settings, palette, still } = scene;
      const head = time / settings.lap;
      pen.save();
      pen.translate(room - border, room - border);
      // Light adds up on a dark page; on a light one it would only wash out.
      if (palette.dark) pen.globalCompositeOperation = "lighter";
      if (settings.style === "electric") drawElectric(pen, settings, head, time, moment, still);
      else if (settings.style === "star") drawStar(pen, settings, head, time);
      else drawBeam(pen, settings, head);
      pen.restore();
    },
  });
};
