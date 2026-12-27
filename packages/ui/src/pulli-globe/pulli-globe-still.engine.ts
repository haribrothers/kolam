// The same globe as one still picture on a 2D canvas, for reduced motion and where WebGL2 is missing.
import { readQuietColors } from "../../system/quiet-zone";
import { arcLift, directionOf, dotsApart, spreadDots } from "./pulli-globe-land.engine";
import type { GlobeLook, GlobeView } from "./styles";

type Point = readonly [number, number, number];

const full = Math.PI * 2;
const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

let kept: { key: string; dots: Float32Array } | undefined;

/** One part of a colour, 0 to 255, as the two letters a canvas colour spells it with. */
const hex = (part: number) =>
  Math.round(Math.min(255, Math.max(0, part)))
    .toString(16)
    .padStart(2, "0");

/** Draws the globe as it faces now, with every arc drawn in full. */
export default function drawStill(canvas: HTMLCanvasElement, look: GlobeLook, view: GlobeView) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const pen = canvas.getContext("2d");
  if (!pen || !width || !height) return;
  const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const host = canvas.parentElement ?? canvas;
  const [dotInk, arcInk, ground] = (
    readQuietColors(host, [look.dotColor, look.arcColor, "var(--background)"]) ?? []
  ).map((parts) => parts.slice(0, 3).map(hex).join(""));
  const ink = (color: string | undefined, alpha: number) =>
    `#${color ?? "000000"}${hex(alpha * 255)}`;
  const radius = view.radius(width, height);
  const focal = radius * Math.sqrt(view.away ** 2 - 1);
  pen.setTransform(ratio, 0, 0, ratio, (width / 2) * ratio, (height / 2) * ratio);

  const [cy, sy, ct, st] = [
    Math.cos(view.yaw),
    Math.sin(view.yaw),
    Math.cos(view.tilt),
    Math.sin(view.tilt),
  ];
  const turned = ([x, y, z]: Point): Point => {
    const deep = z * cy - x * sy;
    return [x * cy + z * sy, y * ct - deep * st, y * st + deep * ct];
  };
  /** Where a place shows, and how large 1 radius is there. */
  const seen = ([x, y, z]: Point) => {
    const each = focal / (view.away - z);
    return [x * each, -y * each, each] as const;
  };
  const facing = ([x, y, z]: Point) => {
    const deep = view.away - z;
    return (z * deep - x * x - y * y) / Math.hypot(x, y, deep);
  };
  const shows = (face: number) =>
    face > 0 ? smooth(0, 0.5, face) : look.farSide * smooth(0, 0.5, -face);

  // The ball's own body, and the light along one side of it.
  const body = pen.createRadialGradient(0, 0, 0, 0, 0, radius);
  body.addColorStop(0, ink(dotInk, 0.02));
  body.addColorStop(0.7, ink(dotInk, 0.03));
  body.addColorStop(1, ink(dotInk, 0.07));
  pen.fillStyle = body;
  pen.beginPath();
  pen.arc(0, 0, radius, 0, full);
  pen.fill();
  if (look.rim > 0) {
    const reach = 1.4;
    for (let turn = 0; turn < 90; turn++) {
      const at = (turn / 90) * full;
      const side = (0.5 + 0.5 * (Math.cos(at) * -0.62 - Math.sin(at) * 0.78)) ** 2.4 * look.rim;
      if (side < 0.01) continue;
      const light = pen.createRadialGradient(0, 0, 0, 0, 0, radius * reach);
      for (const [far, much] of [
        [0.6, 0],
        [0.85, 0.09],
        [0.95, 0.36],
        [1, 0.7],
        [1.005, 0.48],
        [1.1, 0.2],
        [1.2, 0.08],
        [reach, 0],
      ] as const)
        light.addColorStop(far / reach, ink(arcInk, much * side));
      pen.fillStyle = light;
      pen.beginPath();
      pen.moveTo(0, 0);
      // A hair wider than its share would leave lines, so each meets the next exactly.
      pen.arc(0, 0, radius * reach, at - full / 180, at + full / 180);
      pen.fill();
    }
  }

  const apart = dotsApart(look.dotSize, radius);
  const key = `${apart}|${look.landOnly}`;
  if (kept?.key !== key) kept = { key, dots: spreadDots(apart, look.landOnly) };
  const { dots } = kept;
  const size = ((look.dotSize / 2) * (view.away - 1)) / focal;
  for (let dot = 0; dot < dots.length; dot += 4) {
    const place = turned([dots[dot] ?? 0, dots[dot + 1] ?? 0, dots[dot + 2] ?? 0]);
    const face = facing(place);
    const much = shows(face) * (dots[dot + 3] ? 1 : 0.28);
    if (much < 0.01) continue;
    const [x, y, each] = seen(place);
    pen.fillStyle = ink(dotInk, much);
    pen.beginPath();
    pen.ellipse(x, y, size * each * Math.abs(face), size * each, Math.atan2(y, x), 0, full);
    pen.fill();
  }

  const ways = look.points.map(directionOf);
  pen.lineCap = "butt";
  for (const [a, b] of look.arcs) {
    const [begin, end] = [ways[a], ways[b]];
    if (!begin || !end) continue;
    const far = Math.min(
      3.1,
      Math.acos(
        Math.min(1, Math.max(-1, begin[0] * end[0] + begin[1] * end[1] + begin[2] * end[2])),
      ),
    );
    if (far < 0.001) continue;
    const lift = arcLift(look.arcHeight, far);
    let last: readonly [number, number] | undefined;
    for (let step = 0; step <= 72; step++) {
      const along = step / 72;
      const up = 4 * along * (1 - along);
      const high = 1.004 + lift * up * (0.55 + 0.45 * up);
      const [m, n] = [
        (Math.sin((1 - along) * far) / Math.sin(far)) * high,
        (Math.sin(along * far) / Math.sin(far)) * high,
      ];
      const place = turned([
        begin[0] * m + end[0] * n,
        begin[1] * m + end[1] * n,
        begin[2] * m + end[2] * n,
      ]);
      const [x, y] = seen(place);
      // The ball hides what is behind it.
      const hidden = place[2] < 1 / view.away && Math.hypot(x, y) < radius;
      if (last) {
        pen.strokeStyle = ink(arcInk, 0.8 * (hidden ? look.farSide * 0.8 : 1));
        pen.lineWidth = 1.6;
        pen.beginPath();
        pen.moveTo(...last);
        pen.lineTo(x, y);
        pen.stroke();
      }
      last = [x, y];
    }
  }

  const mark = Math.min(4.2, Math.max(2.6, radius / 52)) * (look.shape === "lotus" ? 1.4 : 1);
  for (const [at, way] of ways.entries()) {
    const place = turned(way);
    const face = facing(place);
    const much = shows(face);
    if (much < 0.01) continue;
    const [x, y, each] = seen(place);
    pen.save();
    pen.translate(x, y);
    pen.rotate(Math.atan2(y, x));
    const large = (mark * each * (view.away - 1) * (at === view.active ? 1.55 : 1)) / focal;
    pen.scale(large * Math.max(0.05, Math.abs(face)), large);
    const round = (far: number) => {
      pen.beginPath();
      pen.arc(0, 0, far, 0, full);
    };
    [pen.fillStyle, pen.strokeStyle] = [ink(arcInk, much), ink(arcInk, much)];
    if (look.shape === "lotus") {
      pen.beginPath();
      for (let step = 0; step <= 128; step++) {
        const turn = (step / 128) * full;
        const petal = Math.abs(((turn + 0.3927) % 0.7854) - 0.3927);
        const far = 0.95 + 0.85 * Math.max(0, 1 - petal / 0.3927) ** 0.75;
        pen.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
      }
      pen.fill();
      pen.strokeStyle = ink(ground, much);
      pen.lineWidth = 0.24;
      round(0.62);
      pen.stroke();
    } else if (look.shape === "ring") {
      pen.lineWidth = 0.6;
      round(1.1);
      pen.stroke();
      round(0.38);
      pen.fill();
    } else {
      round(1);
      pen.fill();
      pen.strokeStyle = ink(arcInk, much * 0.4);
      pen.lineWidth = 0.28;
      round(2);
      pen.stroke();
    }
    pen.restore();
  }
}
