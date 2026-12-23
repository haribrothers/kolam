// A live current round the logo's edge: strands of it run along the line, each its own way and at
// its own pace, and near the pointer short arcs reach out for it. The strands writhe on slow waves
// and are always as bright, so nothing flickers.
import { clamp, inkOf, mixRgb, type Rgb, scatter, smooth } from "../../lib/background/background";
import {
  type CreateShapeDrawing,
  type Edge,
  edgesOf,
  onEdge,
  type Spot,
} from "./logo-light-shape.engine";

interface Strand {
  edge: Edge;
  /** Where it starts, how much of the edge it covers, and px a second, below 0 the other way. */
  from: number;
  span: number;
  pace: number;
  seed: number;
}

/** A smooth wave through scattered heights, -1 to 1: it never jumps, along it or in time. */
const wave = (at: number, seed: number) => {
  const cell = Math.floor(at);
  const share = smooth(at - cell);
  return (scatter(cell, seed) * (1 - share) + scatter(cell + 1, seed) * share) * 2 - 1;
};
/** A line's wander at a place and a time: a slow sway with a fine crackle on it. */
const wander = (at: number, time: number, seed: number) =>
  0.7 * wave(at * 0.035 + time * 1.5, seed) +
  0.42 * wave(at * 0.105 - time * 2.6, seed + 9) +
  0.12 * wave(at * 0.3 + time * 3.8, seed + 17);

const arcs = 3;
const introSeconds = 1.2;

export const createSpark: CreateShapeDrawing = (canvas) => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  let edges: Edge[] = [];
  let strands: Strand[] = [];
  let read: unknown;
  let time = 0;
  /** Where on the edge each arc stands, and how far out it has reached, 0 to 1. */
  let reaching = Array.from({ length: arcs }, () => ({ x: 0, y: 0, out: 0 }));

  /** One line drawn as light: a wide soft stroke, a narrower one, and its white-hot middle. */
  const glowing = (points: readonly Spot[], color: Rgb, hot: Rgb, wide: number, alpha: number) => {
    if (points.length < 2) return;
    pen.beginPath();
    // The first line to a place only goes there.
    for (const { x, y } of points) pen.lineTo(x, y);
    for (const [ink, width, strength] of [
      [color, wide * 7, 0.1],
      [color, wide * 3.2, 0.26],
      [color, wide * 1.4, 0.95],
      [hot, wide * 0.6, 1],
    ] as const) {
      pen.strokeStyle = inkOf(ink, strength * alpha);
      pen.lineWidth = width;
      pen.stroke();
    }
  };

  return {
    spill: ({ strength }) => 14 + 14 * strength,
    prepare({ shape }) {
      if (read === shape.picture) return;
      read = shape.picture;
      edges = edgesOf(shape);
      const all = edges.reduce((sum, { length }) => sum + length, 0) || 1;
      let seed = 0;
      strands = edges
        .flatMap((edge) => {
          // About nine strands over the whole logo, and at least one on every edge of any size.
          const many = edge.length < 24 ? 0 : Math.max(1, Math.round((9 * edge.length) / all));
          return Array.from({ length: many }, (_, i): Strand => {
            seed++;
            return {
              edge,
              from: ((i + scatter(seed, 1) * 0.4) / many) * edge.length,
              span: Math.min(edge.length * 0.8, clamp((edge.length / many) * 0.85, 40, 260)),
              pace: (70 + 80 * scatter(seed, 2)) * (seed % 3 === 0 ? -1 : 1),
              seed: seed * 31,
            };
          });
        })
        .slice(0, 40);
    },
    frame(scene, seconds) {
      const { light, ratio, spill, palette, color, color2 } = scene;
      const { look, open, pointer } = light;
      time += seconds * look.speed;
      if (light.intro >= introSeconds) light.intro = -1;
      const drawn = light.intro >= 0 ? smooth(light.intro / introSeconds) : 1;
      const { strength } = look;
      const { dark } = palette;
      const hot = (ink: Rgb) => mixRgb(ink, palette.text, dark ? 0.75 : 0.3);
      pen.setTransform(ratio, 0, 0, ratio, spill * ratio, spill * ratio);
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(-spill, -spill, scene.width, scene.height);
      if (dark) pen.globalCompositeOperation = "lighter";
      pen.lineCap = "round";
      pen.lineJoin = "round";
      const near = Math.max(look.radius, 1);

      for (const { edge, from, span, pace, seed } of strands) {
        const head = from + time * pace;
        const long = span * drawn;
        const way = Math.sign(pace);
        const pieces = 7;
        const each = Math.max(2, Math.ceil(long / pieces / 3));
        const points: Spot[] = [];
        for (let i = 0; i <= pieces * each; i++) {
          const back = (i / (pieces * each)) * long;
          const spot = onEdge(edge, head - way * back);
          // Close to the pointer the current is pulled off the edge towards it.
          const [dx, dy] = [light.x - spot.x, light.y - spot.y];
          const far = Math.hypot(dx, dy) || 1;
          const pull = open * smooth(1 - far / near) * strength;
          const out = wander(back * 1.4 + seed, time, seed) * (1.8 + 2.4 * strength + 2 * pull);
          const lean = Math.min(far * 0.4, pull * 7);
          points.push({
            x: spot.x + spot.nx * out + (dx / far) * lean,
            y: spot.y + spot.ny * out + (dy / far) * lean,
          });
        }
        // It is brightest at its head and thins away behind.
        for (let i = pieces - 1; i >= 0; i--) {
          const at = i / (pieces - 1);
          const ink = mixRgb(color, color2, clamp(at * 0.9 + 0.25 * scatter(seed, 5), 0, 1));
          glowing(
            points.slice(i * each, (i + 1) * each + 1),
            ink,
            hot(ink),
            (2.1 - 1.3 * at) * (0.75 + 0.25 * strength),
            (1 - at) ** 0.8 * Math.min(1, strength * 1.4) * drawn,
          );
        }
      }

      // The whole edge stays faintly lit, so the logo reads where no strand is.
      pen.strokeStyle = inkOf(color, 0.45 * drawn);
      pen.lineWidth = 1;
      for (const { points, length } of edges) {
        pen.beginPath();
        for (const { x, y } of points) pen.lineTo(x, y);
        pen.closePath();
        pen.setLineDash([length * drawn, length]);
        pen.stroke();
      }
      pen.setLineDash([]);

      // The arcs stand on the edge's nearest places, spread out, and lean after the pointer.
      const step = 9;
      const places: (Spot & { far: number })[] = [];
      if (open > 0)
        for (const edge of edges)
          for (let far = 0; far < edge.length; far += step) {
            const spot = onEdge(edge, far);
            const away = Math.hypot(light.x - spot.x, light.y - spot.y);
            if (away < near && away > near * 0.2) places.push({ x: spot.x, y: spot.y, far: away });
          }
      places.sort((a, b) => a.far - b.far);
      const chosen: Spot[] = [];
      for (const place of places) {
        if (chosen.length === arcs) break;
        if (chosen.every((one) => Math.hypot(one.x - place.x, one.y - place.y) > near * 0.24))
          chosen.push(place);
      }
      reaching = reaching.map((arc, i) => {
        const place = pointer.inside ? chosen[i] : undefined;
        const ease = 1 - Math.exp(-seconds * 6);
        if (!place) return { ...arc, out: arc.out * (1 - ease) };
        // One that has gone in starts again where it is wanted; another slides along.
        const slide = arc.out < 0.05 ? 1 : 1 - Math.exp(-seconds * 11);
        return {
          x: arc.x + (place.x - arc.x) * slide,
          y: arc.y + (place.y - arc.y) * slide,
          out: arc.out + (1 - arc.out) * ease,
        };
      });
      reaching.forEach((arc, i) => {
        const shown = arc.out * open * Math.min(1, strength * 1.4);
        if (shown < 0.02) return;
        const [dx, dy] = [light.x - arc.x, light.y - arc.y];
        const far = Math.hypot(dx, dy) || 1;
        // Short of the pointer, so it leans to it and never quite gets there.
        const long = Math.min(far * 0.86, near * 0.62) * arc.out;
        if (long < 3) return;
        const [ax, ay] = [dx / far, dy / far];
        const points = Array.from({ length: 15 }, (_, k): Spot => {
          const at = k / 14;
          const aside =
            wander(at * 60, time * 1.2, 700 + i * 40) *
              Math.sin(Math.PI * Math.min(1, at * 1.15 + 0.02)) *
              long *
              0.15 +
            Math.sin(at * 2.4) * long * 0.12 * (i % 2 ? 1 : -1);
          return { x: arc.x + ax * long * at - ay * aside, y: arc.y + ay * long * at + ax * aside };
        });
        const ink = mixRgb(color, color2, i / arcs);
        for (const [a, b, thin] of [
          [0, 7, 1],
          [6, 11, 0.7],
          [10, 15, 0.42],
        ] as const)
          glowing(points.slice(a, b), ink, hot(ink), 1.5 * thin, shown * (0.35 + 0.65 * thin));
      });
      return strength > 0 && look.speed > 0;
    },
  };
};
