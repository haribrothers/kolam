// What every effect of the grid shares: how the grid lies in the box, what each cell looks like,
// and how a lit cell shines. One effect uses these for a net drawn pixel by pixel, and another for
// cells placed one by one, so a cell looks the same whatever moves it.
import {
  type BackgroundScene,
  type CreatePainter,
  type ShaderProgram,
  scatter,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { type Place, type Plane, tiltedPlane } from "../../lib/tilted-plane/tilted-plane";
import { tokenColor } from "../../system/color";
import type { InteractiveGridLook } from "./styles";

type Scene = BackgroundScene<InteractiveGridLook>;
type Values = Record<string, number | number[]>;

/**
 * How cells are told apart and drawn. uKind: the cell (0 square, 1 dot, 2 line, 3 shape, 4 cube)
 * and the shape (0 hexagon, 1 triangle, 2 diamond, 3 circle, 4 tile). uInk: line width in px, line
 * style, gap, roundness. A cell is one across, and `px` is a pixel in cells.
 *
 * - `rim(q, up)` is how far inside its outline a place is, below 0 outside, and how far along that
 *   side it is, -0.5 to 0.5. Most shapes have three, four or six sides that all face the middle.
 * - `broken` is which part of a side is drawn when lines are dashes, dots, or crosses where they
 *   meet.
 * - `marked(q, up, px)` is how much of its line, in x, and of its inside, in y, covers the pixel.
 *   Where cells touch, each draws its own half of the line between them. A tile has four petals of
 *   an arc in it, like a cement floor tile.
 * - `cube` is a solid cube seen from the front, turned by `turn` about the upright and the level
 *   axis: how much of an edge covers the place, how much of a face, and how lit that face is. Its
 *   eight corners are put in perspective, and each face that looks this way, which is three at most, is measured from its
 *   sides, going round its four corners and back to the first.
 */
const cellKit = `
uniform vec4 uInk;
uniform vec2 uKind;
uniform float uDot;
vec2 rim(vec2 q, float up) {
  float half_ = 0.5 - 0.5 * uInk.z;
  if (uKind.x == 1.0) return vec2(uDot - length(q), 0);
  if (uKind.x == 3.0 && uKind.y != 4.0) {
    if (uKind.y == 3.0) return vec2(half_ - length(q), atan(q.y, q.x) / TAU);
    float sides = uKind.y == 0.0 ? 6.0 : uKind.y == 1.0 ? 3.0 : 4.0, part = TAU / sides;
    float deep = uKind.y == 1.0 ? 0.57735 * half_ : uKind.y == 2.0 ? 0.70711 * half_ : half_;
    if (uKind.y == 1.0) q.y *= up;
    float a = atan(q.y, q.x) + (uKind.y == 1.0 ? part * 0.25 : uKind.y == 2.0 ? part * 0.5 : 0.0);
    a = mod(a + 0.5 * part, part) - 0.5 * part;
    vec2 at = length(q) * vec2(cos(a), sin(a));
    float r = uInk.w * deep * 0.8;
    float wide = deep * tan(0.5 * part);
    vec2 e = vec2(at.x - deep + r, abs(at.y) - (deep - r) * tan(0.5 * part));
    float far = e.y > 0.0 && r > 0.0 ? length(vec2(max(at.x - deep + r, 0.0), e.y)) - r : at.x - deep;
    return vec2(-far, 0.5 * at.y / wide);
  }
  vec2 box = uKind.x == 2.0 ? vec2(half_ * 0.72, 0.5 * uInk.x * uDot) : vec2(half_);
  float r = uKind.x == 2.0 ? min(box.y, uInk.w * box.y + 0.5 * box.y) : uInk.w * half_;
  vec2 d = abs(q) - box + r;
  float far = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
  return vec2(-far, 0.5 * (d.x > d.y ? q.y : q.x) / half_);
}
float broken(float along, float px) {
  float x = abs(along), soft_ = 1.5 * px;
  if (uInk.y < 0.5) return 1.0;
  if (uInk.y < 1.5) return smoothstep(soft_, -soft_, abs(fract(along * 3.0) - 0.5) / 3.0 - 0.09);
  if (uInk.y < 2.5) return smoothstep(soft_, -soft_, abs(fract(along * 5.0) - 0.5) / 5.0 - 0.9 * uInk.x * px);
  return smoothstep(-soft_, soft_, x - 0.32);
}
vec2 marked(vec2 q, float up, float px, float wide) {
  vec2 e = rim(q, up);
  float inside = clamp(e.x / px + 0.5, 0.0, 1.0);
  if (uKind.x == 1.0) return vec2(inside, 0);
  if (uKind.x == 2.0) return vec2(inside * broken(q.x * 0.9, px), 0);
  float line = clamp(0.5 * wide - abs(e.x) / px + 0.5, 0.0, 1.0) * broken(e.y, px);
  if (uKind == vec2(3, 4)) {
    vec2 c = abs(q) - 0.5 + 0.5 * uInk.z;
    float arc = abs(length(c) - 0.5 + 0.5 * uInk.z);
    arc = min(arc, abs(length(c) - 0.28 + 0.28 * uInk.z));
    line = max(line, clamp(0.4 * wide - arc / px + 0.5, 0.0, 1.0) * inside);
  }
  return vec2(line, inside);
}
vec3 cube(vec2 q, vec2 turn, float px, float wide, float near) {
  float half_ = 0.31 * (1.0 - uInk.z);
  if (max(abs(q.x), abs(q.y)) > half_ * 2.05) return vec3(0);
  vec2 c = cos(turn), s = sin(turn);
  vec3 X = vec3(c.x, s.x * s.y, -s.x * c.y), Y = vec3(0, c.y, s.y), Z = vec3(s.x, -c.x * s.y, c.x * c.y);
  vec3 seen = vec3(0);
  for (int f = 0; f < 6; f++) {
    int a = f % 3;
    vec3 n = (f < 3 ? 1.0 : -1.0) * (a == 0 ? X : a == 1 ? Y : Z);
    if (n.z <= half_ * near) continue;
    vec3 u = a == 0 ? Y : a == 1 ? Z : X, v = cross(n, u);
    float least = 9.0;
    vec2 last = vec2(0);
    for (int i = 0; i < 5; i++) {
      vec3 at = half_ * (n + u * (i == 0 || i == 3 || i == 4 ? -1.0 : 1.0) + v * (i == 2 || i == 3 ? 1.0 : -1.0));
      vec2 corner = at.xy / (1.0 - at.z * near);
      if (i > 0) {
        vec2 side = corner - last;
        least = min(least, (side.x * (q.y - last.y) - side.y * (q.x - last.x)) / max(length(side), 1e-4));
      }
      last = corner;
    }
    if (least < -px) continue;
    float on = clamp(least / px + 0.5, 0.0, 1.0);
    float edge = clamp(wide - least / px + 0.5, 0.0, 1.0) * on;
    float lit = 0.35 + 0.65 * max(dot(n, vec3(-0.46, -0.6, 0.65)), 0.0);
    seen = vec3(max(seen.x, edge), max(seen.y, on), mix(seen.z, lit, on));
  }
  return seen;
}
`;

/**
 * Goes before an effect's \`main\`. `shine(m, heat, fill, rest)` colours a cell: `m` is how much of
 * its line and its inside is here, `heat` how lit it is, and `rest` how strong it is unlit. uCube:
 * face opacity, shading, nearness; the last colours are the fill, and a cube's faces and edges.
 */
// Turns the colour about the line from black to white. The rim of the box is dimmer, so the grid
// never ends at a hard edge. A cube's faces are solid and stay dark near the light, so its edges
// draw it; "full" is how much light fills them.
const hueKit = `
uniform float uRainbow;
vec3 hueOf(float t) {
  vec3 c = ramp(0.5 - 0.5 * cos(t * 3.14159));
  if (uRainbow < 0.5) return c;
  float a = t * 5.0 + uTime * 0.6;
  return clamp(c * cos(a) + cross(vec3(0.57735), c) * sin(a) + dot(c, vec3(0.33333)) * (1.0 - cos(a)), 0.0, 1.0);
}
float rimOf(vec2 p) {
  vec2 e = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / vec2(0.62 * uResolution.x / uResolution.y, 0.68);
  return 1.0 - 0.85 * smoothstep(0.35, 1.05, length(e));
}
`;
const shineKit = `${cellKit}
uniform vec4 uCube;
uniform vec2 uRest;
uniform vec3 uFace, uEdge, uFill;
vec4 ink(vec3 hue, float a, float hot) {
  a = min(a, 1.0);
  return uDark > 0.5 ? vec4(mix(hue, vec3(1), min(hot, 0.85)) * a, 1) : vec4(mix(hue, hue * 0.35, min(hot, 1.0)) * a, a);
}
vec4 over(vec4 a, vec4 b) { return uDark > 0.5 ? a + b * (1.0 - min(max(a.r, max(a.g, a.b)), 1.0)) : a + b * (1.0 - a.a); }
vec4 shine(vec2 m, float heat, float hot, vec3 hue, float rest) {
  vec4 line = ink(mix(uColors[2], hue, min(heat * 1.6, 1.0)), m.x * max(rest, heat), hot * m.x);
  return over(line, ink(mix(uFill, hue, min(heat, 1.0) * 0.6), m.y * uRest.y * heat, 0.0));
}
vec4 shineCube(vec3 m, float heat, float full, vec3 hue, float rest) {
  float lit = mix(0.6, m.z, uCube.y);
  vec4 line = ink(mix(uEdge, hue, min(heat, 1.0) * 0.6), m.x * max(rest * 1.15, min(heat * 1.3, 1.0)), heat * 0.6 * m.x);
  return over(line, ink(mix(uFace, hue, min(heat * 1.1, 1.0)), m.y * uCube.x * lit * (0.2 * rest + 0.22 * heat + 0.85 * full), 0.0));
}
`;

/** The start of a shader that draws the net pixel by pixel. `grid(p)` is where a place of the box is in the grid. */
// Which cell a place is in, and where in it. Hexagons stand in rows that are offset by half of
// one, triangles point up and down in turn, and diamonds stand on their corners. Each has its
// middle a third of the way up from its flat side.
export const netFragment = () => `${lightFragment}${hueKit}${shineKit}
uniform vec3 uGrid[3];
struct Cell { ivec2 id; vec2 q; float up; };
vec2 grid(vec2 p) { vec3 g = mat3(uGrid[0], uGrid[1], uGrid[2]) * vec3(p, 1); return g.xy / g.z; }
Cell cellAt(vec2 g) {
  if (uKind.x == 3.0 && uKind.y == 0.0) {
    vec2 row = vec2(1, 1.7320508);
    vec2 a = mod(g, row) - 0.5 * row, b = mod(g - 0.5 * row, row) - 0.5 * row;
    vec2 q = dot(a, a) < dot(b, b) ? a : b, m = g - q;
    return Cell(ivec2(round(m.x * 2.0), round(m.y / 0.8660254)), q, 1.0);
  }
  if (uKind.x == 3.0 && uKind.y == 1.0) {
    float y = g.y / 0.8660254, row = floor(y), in_ = y - row;
    float x = g.x - 0.5 * mod(row, 2.0);
    float left = floor(x + 0.5 * in_), right = floor(x - 0.5 * in_);
    bool up = left == right;
    float flip = up ? -1.0 : 1.0;
    float mid = up ? left + 0.5 : left;
    return Cell(ivec2(round(mid * 2.0 + mod(row, 2.0)), row), vec2(x - mid, (in_ - (up ? 0.33333 : 0.66667)) * 0.8660254), flip);
  }
  if (uKind.x == 3.0 && uKind.y == 2.0) {
    vec2 r = vec2(g.x + g.y, g.y - g.x), c = floor(r) + 0.5, q = r - c;
    return Cell(ivec2(floor(r)), 0.5 * vec2(q.x - q.y, q.x + q.y), 1.0);
  }
  vec2 c = floor(g);
  return Cell(ivec2(c), g - c - 0.5, 1.0);
}
vec2 middleOf(ivec2 id) {
  if (uKind.x == 3.0 && uKind.y == 0.0) return vec2(id) * vec2(0.5, 0.8660254);
  if (uKind.x == 3.0 && uKind.y == 1.0) return (vec2(id) + vec2(0, 0.5)) * vec2(0.5, 0.8660254);
  if (uKind.x == 3.0 && uKind.y == 2.0) return 0.5 * (vec2(id.x - id.y, id.x + id.y) + vec2(0, 1));
  return vec2(id) + 0.5;
}
`;

/**
 * The start of the two shaders that place cells one by one. Each cell is two pixels of \`uCells\`:
 * its place, its turn and its light, then how stretched it is each way, or how far a cube has
 * turned, and what is left for the effect. Its colour and how dim the rim of the box makes it are
 * found here, once for a cell and not for each of its pixels. `rainbow` is where it is on a rainbow.
 */
export const marksVertex = (rainbow: string) => `${lightKit}${hueKit}
uniform highp sampler2D uCells;
uniform vec3 uBack[3];
uniform vec2 uKind;
uniform float uRoom;
out vec2 vQ, vMore;
flat out vec4 vState;
flat out vec3 vHue;
out float vRim;
uniform vec4 uInk, uCube;
// A cube fills well under its room, however it is turned, so its piece is cut down to the box
// round its eight corners in perspective, with a little to spare for its edge. A cube at rest
// then costs a quarter of the pixels, and looks the same.
vec2 cubeBox(vec2 turn, vec2 corner) {
  float half_ = 0.31 * (1.0 - uInk.z);
  vec2 c = cos(turn), s = sin(turn);
  vec3 X = vec3(c.x, s.x * s.y, -s.x * c.y), Y = vec3(0, c.y, s.y), Z = vec3(s.x, -c.x * s.y, c.x * c.y);
  vec2 least = vec2(9), most = vec2(-9);
  for (int i = 0; i < 8; i++) {
    vec3 at = half_ * ((i % 2 == 0 ? -X : X) + (i / 2 % 2 == 0 ? -Y : Y) + (i / 4 == 0 ? -Z : Z));
    vec2 p = at.xy / (1.0 - at.z * uCube.z);
    least = min(least, p);
    most = max(most, p);
  }
  vec2 room = vec2(0.5 * uRoom);
  return clamp(mix(least - 0.06, most + 0.06, corner * 0.5 + 0.5), -room, room);
}
void main() {
  int wide = textureSize(uCells, 0).x;
  ivec2 c = ivec2(gl_VertexID / 6 * 2 % wide, gl_VertexID / 6 * 2 / wide);
  vec4 a = texelFetch(uCells, c, 0), b = texelFetch(uCells, c + ivec2(1, 0), 0);
  int k = abs(gl_VertexID % 6 - 2);
  vec2 corner = vec2(k % 2, k / 2) * 2.0 - 1.0;
  vec2 q = corner * 0.5 * uRoom;
  if (uKind.x == 4.0) q = cubeBox(b.xy, corner);
  vec2 d = uKind.x == 4.0 ? q : q * b.xy;
  d = mat2(cos(a.z), sin(a.z), -sin(a.z), cos(a.z)) * d;
  vec3 p = mat3(uBack[0], uBack[1], uBack[2]) * vec3(a.xy + d, 1);
  gl_Position = vec4(p.x * uResolution.y / uResolution.x * 2.0 - p.z, p.z - p.y * 2.0, 0, p.z);
  vQ = q;
  vMore = b.zw;
  vState = vec4(b.xy, a.zw);
  vHue = hueOf(uRainbow > 0.5 ? ${rainbow} : 1.0 - a.w);
  vRim = rimOf(p.xy / p.z);
}`;
export const marksFragment = () => `${lightFragment}${shineKit}
in vec2 vQ, vMore;
flat in vec4 vState;
flat in vec3 vHue;
in float vRim;
`;

const drifts: Record<InteractiveGridLook["drift"], Place> = {
  none: [0, 0],
  up: [0, 1],
  down: [0, -1],
  left: [1, 0],
  right: [-1, 0],
  diagonal: [-0.7, -0.7],
};

const latticeOf = ({ settings: look, width, height }: Scene, time: number): Plane => {
  const [x, y] = drifts[look.drift];
  return tiltedPlane({
    width,
    height,
    cell: look.cellSize * look.scale,
    tiltX: look.tiltX,
    tiltY: look.tiltY,
    angle: look.angle,
    shift: [-x * time * 0.02, -y * time * 0.02],
  });
};

/** The cells that show, in rows of the same length, each with numbers an effect keeps for it. */
export interface CellField {
  columns: number;
  rows: number;
  /** Each cell's middle in the grid, and 1 for one that points down or -1 for one that points up. */
  places: Float32Array;
  /** The effect's own numbers, `stride` for each cell. */
  state: Float32Array;
}

/**
 * Keeps the cells that show. When the grid drifts or the box changes, each cell that still shows
 * takes its numbers with it.
 */
export const cellField = (stride: number) => {
  let seen = "";
  let first = [0, 0];
  let field: CellField = {
    columns: 0,
    rows: 0,
    places: new Float32Array(0),
    state: new Float32Array(0),
  };
  return ({ settings: look }: Scene, { from, till }: Plane, fresh: boolean): CellField => {
    const shape = look.cell === "shape" ? look.shape : "square";
    const leaning = shape === "hexagon" || shape === "triangle";
    const tall = leaning ? 0.8660254 : shape === "diamond" ? 0.5 : 1;
    const wide = shape === "triangle" ? 0.5 : 1;
    const [left, top] = [Math.floor(from[0] / wide) - 1, Math.floor(from[1] / tall) - 1];
    const columns = Math.ceil(till[0] / wide) + 2 - left;
    const rows = Math.ceil(till[1] / tall) + 2 - top;
    const now = [shape, left, top, columns, rows].join();
    if (now === seen && !fresh) return field;
    const old = fresh || !seen.startsWith(`${shape},`) ? undefined : field;
    const places = new Float32Array(columns * rows * 3);
    const state = new Float32Array(columns * rows * stride);
    for (let i = 0; i < columns * rows; i++) {
      const [x, y] = [left + (i % columns), top + Math.floor(i / columns)];
      const odd = y & 1;
      const up = (x + odd) & 1;
      const middle = {
        square: [x + 0.5, y + 0.5, 1],
        hexagon: [x + odd / 2, y * tall, 1],
        triangle: [x / 2, (y + (up ? 1 / 3 : 2 / 3)) * tall, up ? -1 : 1],
        diamond: [x + odd / 2, (y + 1) / 2, 1],
        circle: [x + 0.5, y + 0.5, 1],
        tile: [x + 0.5, y + 0.5, 1],
      }[shape];
      places.set(middle, i * 3);
      if (!old) continue;
      const [a, b] = [x - (first[0] ?? 0), y - (first[1] ?? 0)];
      if (a < 0 || b < 0 || a >= old.columns || b >= old.rows) continue;
      const at = (b * old.columns + a) * stride;
      state.set(old.state.subarray(at, at + stride), i * stride);
    }
    [seen, first] = [now, [left, top]];
    field = { columns, rows, places, state };
    return field;
  };
};

/** What an effect is given to draw a frame. */
export interface GridFrame extends LightFrame<InteractiveGridLook> {
  lattice: Plane;
  /** Where the light is in the box: the pointer, or the place it wanders to, and how strong. */
  hand: Place;
  /** Where it was, or will be, so many seconds from now while it wanders. */
  astray(later: number): Place;
  heat: number;
  /** How far the grid has come in, 0 to 1. */
  open: number;
  /** Sets a program's uniforms: the cells' own, and these. */
  ready(program: ShaderProgram, values: Values): void;
}

/**
 * A painter for one effect. `rest` is the moment its still frame holds, `pace` how fast its light
 * wanders, and `home` keeps that light near the middle.
 */
export const gridPainter =
  (
    make: (
      gl: WebGL2RenderingContext,
      program: (fragment: string, vertex?: string) => ShaderProgram,
    ) => { paint(frame: GridFrame): void; release?(): void },
    { rest = 20, wave = 3, home = false, pace = 0.5 } = {},
  ): CreatePainter<InteractiveGridLook> =>
  (canvas) =>
    lightPainter<InteractiveGridLook>(
      canvas,
      (gl) => {
        const programs: ShaderProgram[] = [];
        let failed = false;
        const effect = make(gl, (fragment, vertex) => {
          const one = shaderProgram(gl, fragment, vertex);
          failed ||= !one;
          const program = one ?? { set() {}, release() {} };
          programs.push(program);
          return program;
        });
        if (failed) return undefined;
        return {
          colors: (look) =>
            [
              look.color,
              look.color2,
              look.color3,
              look.fillColor,
              look.faceColor,
              look.edgeColor,
            ].map(tokenColor),
          paint(frame) {
            const { scene, now, use } = frame;
            const { settings: look, palette, width, height, ratio, still } = scene;
            const lattice = latticeOf(scene, now.time);
            const wide = width / height;
            // Until the pointer comes a light wanders over the grid in wide, slow loops.
            const far = home ? 0.16 : 0.75;
            const wander = (later: number): Place => {
              const t = (now.time + later) * pace + scatter(look.seed) * 9;
              if (!look.wander) return [wide / 2, 0.5];
              return [
                wide * (0.5 + 0.46 * far * Math.sin(t * 0.83)),
                0.5 + 0.42 * far * Math.sin(t * 1.31 + 0.8),
              ];
            };
            const astray = wander(0);
            const near = Math.min(1, now.near);
            // Light jumps to the pointer as it fades in there; what turns glides over to it.
            const on = home ? smooth(near) : near > 0.02 ? 1 : 0;
            const colors = palette.colors.map((color) => color.map((one) => one / 255));
            const shade = (i: number) => colors[i] ?? [0, 0, 0];
            effect.paint({
              ...frame,
              lattice,
              hand: [astray[0] + (now.x - astray[0]) * on, astray[1] + (now.y - astray[1]) * on],
              astray: wander,
              heat: on > 0.5 ? near * look.pointerPull : look.wander ? 0.85 * (1 - near) : 0,
              open: still || !look.entrance ? 1 : smooth(now.age / 1.6),
              ready: (program, values) =>
                use(program, {
                  uCount: 2,
                  uGrid: lattice.to,
                  uBack: lattice.back,
                  uKind: [
                    ["square", "dot", "line", "shape", "cube"].indexOf(look.cell),
                    ["hexagon", "triangle", "diamond", "circle", "tile"].indexOf(look.shape),
                  ],
                  uInk: [
                    look.lineWidth * ratio,
                    ["solid", "dashed", "dots", "crosses"].indexOf(look.lineStyle),
                    look.gap,
                    look.roundness,
                  ],
                  // A dot's radius, or what a px of a line's width is, in cells.
                  uDot: (look.cell === "dot" ? look.dotSize / 2 : 1 / ratio) / lattice.px,
                  uCube: [look.faceOpacity, look.shading, look.perspective * 1.5, 0],
                  uRest: [look.restOpacity, look.fillOpacity],
                  uRainbow: look.rainbow ? 1 : 0,
                  uFill: shade(3),
                  uFace: shade(4),
                  uEdge: shade(5),
                  ...values,
                }),
            });
          },
          release() {
            for (const program of programs) program.release();
            effect.release?.();
          },
        };
      },
      { wave, rest, floor: 0.6 },
    );
