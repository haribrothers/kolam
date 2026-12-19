// Runs the two looks that are a real liquid, ether and rangoli: a grid fluid solved on the graphics
// card, the colour it carries, what stirs it and how it starts. Each look has its own drawing.
import {
  type BackgroundPainter,
  type BackgroundScene,
  cardDone,
  clamp,
  inkOf,
  type ShaderProgram,
  shaderKit,
  shaderProgram,
  shaderSurface,
  shaderUniforms,
  smooth,
} from "../../lib/background/background";
import { type Kolam, kolamRandom, loopPath, makeKolam } from "../../lib/kolam-lines/kolam-lines";
import { tokenColor } from "../../system/color";
import type { FluidLook } from "./styles";

// The water is solved the textbook way, on a grid that wraps round at its edges: forces, curl,
// viscosity, divergence, a pressure solve in small steps and its slope taken away, then velocity
// and powder carried along the flow. Distances are in box heights and time in seconds, and up is
// up. One program does every step: uStep says which, uA, uB and uC are the fields it reads, and
// uP and uQ its numbers. The powder field holds how much of each colour lies at each point.
// Step 5 also runs slow currents over the whole box, which repeat at its edges as the grid does,
// and step 6 brings colour up where the liquid runs fast.
const solver = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uA, uB, uC;
uniform int uStep;
uniform vec2 uSize;
uniform float uAspect, uDt;
uniform vec4 uP, uQ;
uniform float uPetals, uRing, uSpin, uCap, uChurn, uWall;
const float TURN = 6.2831853;
vec4 near(sampler2D s, float x, float y) { return texture(s, (gl_FragCoord.xy + vec2(x, y)) / uSize); }
vec4 capped(vec4 c, float cap) {
  float all = c.r + c.g + c.b;
  if (cap > 0.0 && all > cap) c.rgb *= cap / all;
  return c;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec4 a = texture(uA, uv);
  vec2 back = uv - uDt * a.xy / vec2(uAspect, 1);
  if (uStep == 0) o = uP.x * a;
  else if (uStep == 1) o = uP.x * texture(uB, back);
  else if (uStep == 2) {
    vec4 carried = texture(uC, uv) + 0.5 * (texture(uB, uv) - texture(uC, 2.0 * uv - back));
    vec2 cell = floor(back * uSize - 0.5) + 0.5;
    vec4 p = texture(uB, cell / uSize);
    vec4 q = texture(uB, (cell + vec2(1, 0)) / uSize);
    vec4 r = texture(uB, (cell + vec2(0, 1)) / uSize);
    vec4 s = texture(uB, (cell + 1.0) / uSize);
    o = uP.x * max(clamp(carried, min(min(p, q), min(r, s)), max(max(p, q), max(r, s))), 0.0);
  } else if (uStep == 3) {
    vec2 d = uv - uP.xy;
    d -= floor(d + 0.5);
    d.x *= uAspect / uP.w;
    float petal = 1.0 + uPetals * cos(8.0 * atan(d.y, d.x));
    float far = uRing > 0.0 ? length(d) - uRing * petal : length(d) / petal;
    float shape = exp(-far * far / (uP.z * uP.z));
    o = capped(a + uQ * shape + vec4(uSpin * shape * vec2(-d.y, d.x) / uP.z, 0, 0), uCap);
  } else if (uStep == 4)
    o = capped(a + uP.x * vec4(texture(uB, uv).rgb * vec3(1, 1.1, 0.9), 0), uCap);
  else if (uStep == 5) {
    vec2 r = (uv - 0.5) * vec2(uAspect, 1);
    vec2 drift = uP.xy + uP.z * TURN * vec2(-r.y, r.x) / (1.0 + 2.0 * dot(r, r));
    vec2 churn = vec2(
      sin(TURN * uv.y + 1.4 * sin(TURN * 2.0 * uv.x + uQ.x * 0.43) + uQ.x * 0.21) + 0.6 * sin(TURN * (2.0 * uv.y - uv.x) - uQ.x * 0.37),
      sin(TURN * 2.0 * uv.x + 1.2 * sin(TURN * uv.y - uQ.x * 0.39) - uQ.x * 0.27) + 0.6 * sin(TURN * (3.0 * uv.x + uv.y) + uQ.x * 0.31));
    o = vec4(a.xy + uDt * (uP.w * drift + uChurn * churn), 0, 0);
  } else if (uStep == 6) {
    float fast = length(texture(uB, uv).xy);
    vec3 mixed = 0.5 + 0.5 * cos(TURN * (vec3(0, 0.3333, 0.6667) + uv.x + 0.4 * sin(TURN * uv.y + uP.y * 0.1) + uP.y * 0.02));
    o = capped(a + vec4(mixed * mixed * uP.x * smoothstep(0.02, 0.5, fast), 0), uCap);
  } else {
    vec4 l = near(uA, -1.0, 0.0);
    vec4 r = near(uA, 1.0, 0.0);
    vec4 b = near(uA, 0.0, -1.0);
    vec4 t = near(uA, 0.0, 1.0);
    if (uStep == 7) o = vec4(0.5 * uSize.y * vec2(r.y - l.y - t.x + b.x, r.x - l.x + t.y - b.y), 0, 0);
    else if (uStep == 8) {
      vec2 turn = vec2(abs(t.x) - abs(b.x), abs(r.x) - abs(l.x));
      turn /= length(turn) + 1e-4;
      o = vec4(clamp(texture(uB, uv).xy + uP.x * uDt * a.x * turn * vec2(1, -1), -4.0, 4.0), 0, 0);
    } else if (uStep == 9) o = mix(a, 0.25 * (l + r + b + t), uP.x);
    else if (uStep == 10)
      o = 0.25 * (l + r + b + t - texture(uB, uv).y / (uSize.y * uSize.y));
    else {
      o = texture(uB, uv) - 0.5 * uSize.y * vec4(r.x - l.x, t.x - b.x, 0, 0);
      if (uWall > 0.5) {
        vec2 rim = 2.5 / uSize;
        vec2 inward = abs(o.xy);
        o.xy = mix(o.xy, inward, vec2(lessThan(uv, rim)));
        o.xy = mix(o.xy, -inward, vec2(greaterThan(uv, 1.0 - rim)));
      }
    }
  }
}`;

const steps = {
  scale: 0,
  carry: 1,
  correct: 2,
  splat: 3,
  lay: 4,
  force: 5,
  colour: 6,
  spread: 7,
  swirl: 8,
  thicken: 9,
  press: 10,
  settle: 11,
};

// What both looks read: uA is the colour the liquid carries and uB its flow. uLook: glow, shading,
// grain and opacity.
export const display = `${shaderKit}
uniform sampler2D uA, uB;
uniform vec2 uTexel, uFinish;
uniform vec4 uLook;
uniform int uUse;
float amountAt(vec2 uv) {
  vec3 d = texture(uA, uv).rgb;
  return d.r + d.g + d.b;
}
float softAt(vec2 uv, float r) {
  float sum = amountAt(uv);
  for (float i = 0.0; i < 8.0; i++) sum += amountAt(uv + vec2(cos(i * 0.785398), sin(i * 0.785398)) * r * uTexel);
  return sum / 9.0;
}
float flowAt(vec2 uv) { return length(texture(uB, uv).xy); }
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * 2.0;
  return t < 1.0 ? mix(uColors[0], uColors[1], t) : mix(uColors[1], uColors[2], t - 1.0);
}
vec3 wheel(float t) { return 0.55 + 0.45 * cos(TAU * (t + vec3(0.0, 0.67, 0.33))); }
void finish(vec3 c, float a) {
  vec2 at = gl_FragCoord.xy / uResolution;
  vec2 rim = min(at, 1.0 - at) * vec2(uResolution.x / uResolution.y, 1.0);
  a *= mix(1.0, smoothstep(0.0, 0.5 * uFinish.y + 1e-4, min(rim.x, rim.y)), step(0.001, uFinish.y));
  show(c * uFinish.x, a * uLook.w);
}
`;

/**
 * Grid cells down the box for the flow and the powder, and pressure steps, at each quality. The
 * least is only for a computer that can't keep up with low.
 */
const grids = {
  least: [40, 112, 5],
  low: [80, 256, 12],
  medium: [128, 400, 20],
  high: [192, 600, 28],
} as const;
/** The most ms a frame's worth of work at medium may take, before the quality comes down by one,
 * two and three steps. A card that needs a whole frame for it goes straight to the least. */
const paces = [9, 13, 17];
/** The most powder one point holds, so a pile never turns to a flat block of colour. */
const cap = 1.6;
/** Seconds the rangoli takes to settle, the bloom to open, a splash to open, and the old powder
 * to clear before a new design; the least time between splashes, and the pointer's rest before
 * the water stirs itself. */
const laySeconds = 2.6;
const bloomSeconds = 3;
const liquidBloomSeconds = 1.5;
const splashSeconds = 1.1;
const clearSeconds = 0.6;
const splashGapSeconds = 0.5;
const idleSeconds = 2.5;

/** The rangoli for a seed, in a box `height` tall, and how to turn and stretch it. */
export const rangoliOf = (seed: number, width: number, height: number) => {
  const random = kolamRandom(seed * 7 + 3);
  const curve = kolamRandom(seed)() < 0.5 ? 0 : 0.6;
  const staggered = random() < 0.5;
  const count = staggered ? 3 + Math.floor(random() * 2) : 5 + Math.floor(random() * 3);
  // Staggered rows, or a square laid on its corner and drawn wider than tall on a wide box.
  const unit = staggered
    ? (height * 0.8) / (2 * count + 2)
    : (height * 0.94) / ((count + 0.5) * Math.SQRT2);
  const kolam: Kolam = makeKolam({
    cols: count,
    grid: staggered ? "diamond" : "square",
    symmetry: random() < 0.5 ? "four-way" : "rotational",
    loops: 1 + (seed % 2),
    curve,
    seed,
    unit,
  });
  return {
    line: kolam.loops.map(loopPath).join(""),
    dots: kolam.dots,
    spacing: staggered ? unit * Math.SQRT2 : unit,
    turn: staggered ? 0 : 45,
    stretch: staggered ? 1 : clamp((width / height) * 0.85, 1, 1.5),
  };
};

interface Field {
  texture: WebGLTexture | null;
  buffer: WebGLFramebuffer | null;
  width: number;
  height: number;
}

/** A field and the spare one its next state is written into. */
type Pair = [now: Field, next: Field];

/** One colour of powder, or the two either side of a point on the round of three. */
const powderAt = (turn: number, amount: number) => {
  const at = ((turn % 3) + 3) % 3;
  const first = Math.floor(at);
  return [0, 1, 2, 3].map(
    (i) => (i === first ? 1 - at + first : i === (first + 1) % 3 ? at - first : 0) * amount,
  );
};

const start = () => ({
  time: 0,
  /** Seconds into the intro, or -1 when it is over; and seconds left of clearing before it. */
  laying: 0,
  clearing: 0,
  splashes: [] as { x: number; y: number; age: number; turn: number }[],
  splashed: -1,
  turn: 0,
  /** The pointer, 0 to 1 from the bottom left, and its eased push. */
  x: 0.5,
  y: 0.5,
  vx: 0,
  vy: 0,
  idle: 99,
  stirred: 0,
  auto: 0,
  shown: [0.5, 0.5, 0],
});

/** A painter for a look that is a real liquid, drawn by `shader`; nothing without WebGL2 and half-float fields. */
export const createFluid = (
  canvas: HTMLCanvasElement,
  shader: string,
): BackgroundPainter<FluidLook> | undefined => {
  const surface = shaderSurface(canvas, shader);
  const gl = canvas.getContext("webgl2");
  const program: ShaderProgram | undefined = gl ? shaderProgram(gl, solver) : undefined;
  if (!surface || !gl || !program) return undefined;
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float"))
    return undefined;

  type Scene = BackgroundScene<FluidLook>;
  let now = start();
  let flow: Pair | undefined;
  let press: Pair | undefined;
  let powder: Pair | undefined;
  let ahead: Field | undefined;
  let spread: Field | undefined;
  let solves = 20;
  let aspect = 1;
  let picture: WebGLTexture | null = null;
  let design = "";
  /** The rangoli as drawn, until the graphics card has it. */
  let sheet: HTMLCanvasElement | undefined;
  /** Frames left of running the liquid on, two steps at a time. */
  let warming = 0;
  let settled = "";

  const texture = (wrap: number) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, wrap],
      [gl.TEXTURE_WRAP_T, wrap],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    return made;
  };
  const field = (width: number, height: number, values: Float32Array | null = null): Field => {
    const made = { texture: texture(gl.REPEAT), buffer: gl.createFramebuffer(), width, height };
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      width,
      height,
      0,
      gl.RGBA,
      values ? gl.FLOAT : gl.HALF_FLOAT,
      values,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made.texture, 0);
    return made;
  };
  const drop = (fields: (Field | undefined)[] = []) => {
    for (const one of fields) {
      if (!one) continue;
      gl.deleteTexture(one.texture);
      gl.deleteFramebuffer(one.buffer);
    }
  };
  /** Binds what a step reads. A unit it doesn't use repeats the first, never the field it writes. */
  const bind = (...textures: (WebGLTexture | null | undefined)[]) => {
    for (const unit of [0, 1, 2]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[unit] ?? textures[0] ?? null);
    }
  };

  /** Runs one step of the solver over a field. */
  const run = (
    step: keyof typeof steps,
    into: Field,
    reads: (Field | undefined)[],
    values: Record<string, number | readonly number[]> = {},
  ) => {
    bind(...reads.map((read) => read?.texture));
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.buffer);
    gl.viewport(0, 0, into.width, into.height);
    program.set({
      uA: 0,
      uB: 1,
      uC: 2,
      uStep: steps[step],
      uSize: [into.width, into.height],
      uAspect: aspect,
      uP: [1, 0, 0, 0],
      uQ: [0, 0, 0, 0],
      uPetals: 0,
      uRing: 0,
      uSpin: 0,
      uCap: 0,
      uChurn: 0,
      uWall: 0,
      ...values,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** Runs a step that changes a field in place. */
  const change = (
    step: keyof typeof steps,
    pair: Pair,
    values: Record<string, number | readonly number[]>,
    ...others: (Field | undefined)[]
  ) => {
    run(step, pair[1], [pair[0], ...others], values);
    pair.reverse();
  };
  const splat = (
    pair: Pair,
    [x, y, radius, wide = 1]: number[],
    value: readonly number[],
    more: Record<string, number> = {},
  ) => change("splat", pair, { uP: [x ?? 0, y ?? 0, radius ?? 1, wide], uQ: value, ...more });

  /** How many steps the quality has come down for a slow graphics card, and late frames so far. */
  let eased = 0;
  let late = 0;

  /** Fits the fields to the box and the quality, carrying the water over. */
  const shapeUp = ({ settings, coarse, width, height, ratio }: Scene) => {
    const order = ["least", "low", "medium", "high"] as const;
    const wish = order.indexOf(settings.quality);
    // A phone starts a step lower, and a graphics card that can't keep up goes down from there.
    const quality = order[Math.max(0, Math.max(1, wish - (coarse ? 1 : 0)) - eased)] ?? "low";
    const [flowRows, powderRows, passes] = grids[quality];
    aspect = width / height;
    solves = passes;
    const wide = (rows: number) => Math.max(8, Math.round(rows * aspect));
    const rows = clamp(Math.round(height * ratio), 32, powderRows);
    if (flow?.[0].width === wide(flowRows) && powder?.[0].width === wide(rows)) return;
    const pair = (count: number, old?: Pair): Pair => {
      const made: Pair = [field(wide(count), count), field(wide(count), count)];
      if (old) run("scale", made[0], [old[0]]);
      return made;
    };
    const before = [...(flow ?? []), ...(press ?? []), ...(powder ?? []), ahead, spread];
    [flow, press, powder] = [pair(flowRows, flow), pair(flowRows), pair(rows, powder)];
    [ahead, spread] = [field(wide(rows), rows), field(wide(flowRows), flowRows)];
    drop(before);
    design = "";
    curves = {};
  };

  /** Each rangoli once it is worked out, as the search for it takes time. */
  let curves: Record<string, ReturnType<typeof rangoliOf>> = {};
  const curve = (own: number, { width, height }: { width: number; height: number }) => {
    curves[own] ??= rangoliOf(own, width, height);
    return curves[own];
  };

  /**
   * Draws the seed's rangoli, line in red, dots in green and a soft band in blue, with a smaller
   * one toward each corner and loose powder between them, so the whole box has its share.
   */
  const drawPicture = ({ seed }: FluidLook, { width, height }: Field) => {
    const key = `${seed} ${width} ${height}`;
    if (key === design) return;
    design = key;
    sheet = Object.assign(document.createElement("canvas"), { width, height });
    // Kept off the graphics card, which would otherwise have to finish its queue to hand it back.
    const pen = sheet.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    pen.fillStyle = inkOf([0, 0, 0]);
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "lighter";
    const dot = (x: number, y: number, radius: number) => {
      pen.moveTo(x + radius, y);
      pen.arc(x, y, radius, 0, Math.PI * 2);
    };
    const stamp = (own: number, x: number, y: number, size: number) => {
      const { line, dots, spacing, turn, stretch } = curve(own, { width, height });
      pen.save();
      pen.translate(x, y);
      pen.scale(stretch * size, size);
      pen.rotate((turn * Math.PI) / 180);
      pen.lineJoin = "round";
      const path = new Path2D(line);
      for (const [share, strength, part] of [
        [0.15, 1, 0],
        [0.6, 0.2, 2],
        [0.46, 0.22, 2],
        [0.32, 0.25, 2],
      ] as const) {
        pen.lineWidth = Math.max(1.5, spacing * share);
        pen.strokeStyle = inkOf([part === 0 ? 255 : 0, 0, part === 2 ? 255 : 0], strength);
        pen.stroke(path);
      }
      // Each dot has four grains round it.
      pen.fillStyle = inkOf([0, 255, 0]);
      pen.beginPath();
      for (let i = 0; i < dots.length; i += 2) {
        const [left, down] = [dots[i] ?? 0, dots[i + 1] ?? 0];
        dot(left, down, Math.max(1.2, spacing * 0.1));
        for (const [a, b] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ] as const)
          dot(left + a * spacing * 0.14, down + b * spacing * 0.14, spacing * 0.035);
      }
      pen.fill();
      pen.restore();
    };
    stamp(seed, width / 2, height / 2, 1);
    if (width > height * 1.2)
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const)
        stamp(seed + 1, x * width, y * height, 0.62);
    const random = kolamRandom(seed + 5);
    for (const color of [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
    ] as const) {
      pen.fillStyle = inkOf(color, 0.8);
      pen.beginPath();
      for (let i = 0; i < 130; i++)
        dot(random() * width, random() * height, height * 0.0035 * (0.4 + random()));
      pen.fill();
    }
  };
  const lay = (look: FluidLook, water: Pair, share: number) => {
    drawPicture(look, water[0]);
    if (sheet) {
      gl.activeTexture(gl.TEXTURE0);
      if (picture) gl.deleteTexture(picture);
      picture = texture(gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      sheet = undefined;
    }
    const reads = { texture: picture } as Field;
    // Light needs more of it than powder does to read as bright.
    const much = look.look === "ether" ? 2.2 : 1;
    change("lay", water, { uP: [share * much, 0, 0, 0], uCap: cap }, reads);
  };
  /** Opens the bloom from one share of the way to another: a heart, then rings in eight petals. */
  const bloom = (water: Pair, from: number, to: number, liquid = false) => {
    // Liquid opens over the whole box, and needs more to glow than powder does to show.
    const [much, reach, band] = liquid ? [3.2, 0.75, 0.06] : [1, 0.4, 0.035];
    const at = (from + to) / 2;
    const wide = clamp(aspect * 0.85, 1, 1.6);
    const turn = Math.min(5, at * 5);
    if (at < 0.15)
      splat(water, [0.5, 0.5, 0.05, wide], powderAt(turn, ((to - from) * much) / 0.15), {
        uCap: cap,
      });
    else
      splat(water, [0.5, 0.5, band, wide], powderAt(turn, (to - from) * 2.6 * much), {
        uRing: 0.02 + reach * at,
        uPetals: 0.12,
        uCap: cap,
      });
  };

  /** Lays the design a step further, once the old powder has cleared. */
  const layOn = (look: FluidLook, water: Pair, stream: Pair, dt: number) => {
    if (now.clearing > 0) {
      now.clearing -= dt;
      const keep = now.clearing <= 0 ? 0 : Math.exp(-dt * 7);
      return change("scale", water, { uP: [keep, 0, 0, 0] });
    }
    if (now.laying < 0) return;
    const before = now.laying;
    if (look.start === "none") {
      now.laying = -1;
      return;
    }
    const liquid = look.look === "ether";
    const opening = liquid ? liquidBloomSeconds : bloomSeconds;
    const whole = look.start === "bloom" ? opening : laySeconds;
    now.laying += dt;
    const [from, to] = [smooth(before / whole), smooth(now.laying / whole)];
    if (look.start === "bloom") {
      bloom(water, from, to, liquid);
      if (before === 0) splat(stream, [0.5, 0.5, 0.2], [0, 0, 0, 0], { uSpin: 0.12 });
    } else {
      lay(look, water, to - from);
      // A few soft eddies as the powder lands, so it settles rather than appears.
      if (before === 0)
        for (let i = 0; i < 4; i++) {
          const angle = (i / 4) * Math.PI * 2 + 0.6;
          const place = [
            0.5 + (0.16 * Math.cos(angle)) / aspect,
            0.5 + 0.16 * Math.sin(angle),
            0.12,
          ];
          splat(stream, place, [0, 0, 0, 0], { uSpin: i % 2 ? 0.05 : -0.05 });
        }
    }
    if (now.laying >= whole) now.laying = -1;
  };

  /** What the pointer, the idle stirring and the splashes do to the water. */
  const stir = (scene: Scene, water: Pair, stream: Pair, dt: number, free: number) => {
    const { settings: look, pointer, width, height } = scene;
    const liquid = look.look === "ether";
    const [x, y] = [pointer.x / width, 1 - pointer.y / height];
    const moved = pointer.inside && now.shown[2] !== 0 && (x !== now.x || y !== now.y);
    const push = [
      moved ? clamp(((x - now.x) * aspect) / dt, -6, 6) : 0,
      moved ? clamp((y - now.y) / dt, -6, 6) : 0,
    ] as const;
    now.idle = moved ? 0 : now.idle + dt;
    if (pointer.inside) [now.x, now.y] = [x, y];
    const keep = look.momentum * 0.92 ** (dt * 60);
    now.vx = now.vx * keep + push[0] * (1 - keep);
    now.vy = now.vy * keep + push[1] * (1 - keep);
    if (look.followPointer && Math.hypot(now.vx, now.vy) > 0.01) {
      const [brush, force] = [0.045 * look.pointerSize, 0.1 * look.force * look.pointerPull];
      splat(stream, [now.x, now.y, brush], [now.vx * force, now.vy * force, 0, 0]);
      // Liquid is full of colour already, so it takes more of it, and a wider ribbon, to show.
      const [most, wide] = liquid ? [2.5, 1.7] : [0.5, 1];
      const speed = Math.hypot(...push) * 3;
      if (look.addPowder && speed > 0.02) {
        now.stirred += dt;
        const much = Math.min(most, speed * dt * 5 * most);
        const grains = powderAt(now.stirred / 1.2, much);
        // The fourth channel marks what was laid by hand, so the flow's own colours don't hide it.
        grains[3] = much;
        splat(water, [now.x, now.y, brush * wide], grains, { uCap: cap });
      }
    }

    // Slow sticks trace loops round the box: several keep the liquid of ether running, and one
    // stirs the rangoli only while the pointer rests.
    const wanted = look.autoStir && (liquid || now.idle > idleSeconds) ? 1 : 0;
    now.auto += (wanted - now.auto) * (1 - Math.exp(-dt));
    if (now.auto > 0.01) {
      const sticks = liquid ? 4 : 1;
      for (let i = 0; i < sticks; i++) {
        const own = look.seed * 0.7 + i * 2.4;
        const at = (t: number) =>
          [
            0.5 + 0.4 * Math.sin(t * (0.9 + i * 0.17) + own) + 0.06 * Math.sin(t * 2.3 + own),
            0.5 + 0.36 * Math.sin(t * (1.3 - i * 0.15) + own * 1.7),
          ] as const;
        const t = now.time * (liquid ? 0.55 : 0.35);
        const [here, next] = [at(t), at(t + 0.01)];
        const force = (liquid ? 11 : 7) * look.autoStrength * now.auto * free;
        const move = [(next[0] - here[0]) * aspect * force, (next[1] - here[1]) * force, 0, 0];
        splat(stream, [...here, liquid ? 0.085 : 0.06], move);
        if (look.addPowder) {
          const grains = powderAt(now.time / 4.8 + i, dt * 0.9 * look.autoStrength * now.auto);
          splat(water, [...here, 0.035], grains, { uCap: cap });
        }
      }
    }

    // A splash opens over a second: powder in soft petals, and one slow turn.
    now.splashes = now.splashes.filter((splash) => {
      const [from, to] = [splash.age, splash.age + dt].map((age) => smooth(age / splashSeconds));
      const place = [splash.x, splash.y, look.splashSize * (0.025 + 0.09 * (to ?? 1))];
      const grains = powderAt(splash.turn, ((to ?? 1) - (from ?? 0)) * 1.6);
      splat(water, place, grains, { uPetals: 0.18, uCap: cap });
      if (splash.age === 0)
        splat(stream, [splash.x, splash.y, look.splashSize * 0.1], [0, 0, 0, 0], { uSpin: 0.18 });
      splash.age += dt;
      return splash.age < splashSeconds;
    });

    // What is drawn eases after the pointer.
    const ease = 1 - Math.exp(-dt * 4);
    const slow = 1 - Math.exp(-dt * 2);
    const to = (list: number[], goal: readonly number[], share: number) =>
      list.map((value, i) => value + ((goal[i] ?? value) - value) * share);
    now.shown = [
      ...to(now.shown.slice(0, 2), [now.x, now.y], ease),
      ...to(now.shown.slice(2), [pointer.inside ? 1 : 0], slow),
    ];
  };

  /** Moves the water on by one step. */
  const step = (scene: Scene, dt: number) => {
    if (!flow || !press || !powder || !ahead || !spread) return;
    const { settings: look } = scene;
    if (look.start === "rangoli" && now.laying === 0 && now.clearing <= 0) {
      // One search to a frame, then the drawing in one of its own, so none is long. The water is
      // still empty, so it waits.
      const missing = [look.seed, look.seed + 1].find((own) => !curves[own]);
      if (missing) return void curve(missing, powder[0]);
      if (design === "") return drawPicture(look, powder[0]);
    }
    now.time += dt;
    const calm = 1 - look.persistence;
    const slowing = 0.2 + 3.2 * calm ** 1.5 + look.thickness * 0.8;
    const speed = look.driftSpeed * 0.12;
    const drift = {
      none: [0, 0, 0],
      around: [0, 0, look.driftSpeed * 0.05],
      down: [0, -speed, 0],
      up: [0, speed, 0],
      left: [-speed, 0, 0],
      right: [speed, 0, 0],
    }[look.drift];
    const liquid = look.look === "ether";
    // A liquid that opens from a drawing holds back until the drawing has been seen.
    const held = { none: 0, bloom: 0.1, rangoli: 1.6 }[look.start];
    const free = !liquid || held === 0 ? 1 : smooth((now.time - held) / (held * 0.6 + 1.6));
    change("force", flow, {
      uDt: dt,
      uP: [...drift, slowing],
      uQ: [now.time + look.seed * 7, 0, 0, 0],
      uChurn: liquid && look.autoStir ? look.autoStrength * 0.5 * free : 0,
    });
    if (liquid)
      change(
        "colour",
        powder,
        { uP: [dt * 1.9 * free, now.time + look.seed * 7, 0, 0], uCap: 2.4 },
        flow[0],
      );
    layOn(look, powder, flow, dt);
    stir(scene, powder, flow, dt, free);

    // Eddies keep their curl, and thick water shares its motion with its neighbours.
    run("spread", spread, [flow[0]]);
    if (look.swirl > 0) {
      run("swirl", flow[1], [spread, flow[0]], { uDt: dt, uP: [look.swirl * 0.035, 0, 0, 0] });
      flow.reverse();
    }
    for (let i = 0; i < Math.ceil(look.thickness * 2); i++)
      change("thicken", flow, { uP: [look.thickness * 0.6, 0, 0, 0] });

    // The flow neither bunches up nor thins out: pressure evens it.
    run("spread", spread, [flow[0]]);
    change("scale", press, { uP: [0.8, 0, 0, 0] });
    for (let i = 0; i < solves; i++) change("press", press, {}, spread);
    run("settle", flow[1], [press[0], flow[0]], { uWall: look.bounceEdges ? 1 : 0 });
    flow.reverse();

    // The flow carries itself, then the powder, whose lines are kept sharp on the way.
    change("carry", flow, { uDt: dt, uP: [Math.exp(-slowing * dt), 0, 0, 0] }, flow[0]);
    run("carry", ahead, [flow[0], powder[0]], { uDt: dt });
    run("correct", powder[1], [flow[0], powder[0], ahead], {
      uDt: dt,
      uP: [
        Math.exp(-(liquid ? (0.35 + 2.6 * calm) * Math.max(0.15, free) : 0.5 * calm * calm) * dt),
        0,
        0,
        0,
      ],
    });
    powder.reverse();
  };

  /** Runs the liquid on before anything shows, so it is flowing from the first frame. */
  const runOn = (scene: Scene, count = eased ? 8 : 48) => {
    const dt = eased ? 0.16 : 1 / 24;
    now.auto = 1;
    for (let i = 0; i < count; i++) step(scene, dt);
  };

  const begin = (clear: boolean) => {
    Object.assign(now, { laying: 0, clearing: clear ? clearSeconds : 0, splashes: [] });
  };
  const splash = (x: number, y: number) => {
    if (now.time - now.splashed < splashGapSeconds) return;
    now.splashed = now.time;
    now.splashes.push({ x, y, age: 0, turn: now.turn++ });
  };
  const read = (one: Field) => {
    const values = new Float32Array(one.width * one.height * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, one.buffer);
    gl.readPixels(0, 0, one.width, one.height, gl.RGBA, gl.FLOAT, values);
    return { width: one.width, height: one.height, values };
  };

  return {
    ownQuiet: true,
    // For a slow graphics card the picture is drawn smaller too, and the browser scales it up. The
    // least is still twice as fine as the liquid itself, and leaves half of each frame free: without
    // a graphics card the page waits for every frame, so one late frame must not add up to a stall.
    get detail() {
      return eased > 2 ? 0.36 : eased > 1 ? 0.7 : 1;
    },
    async ready() {
      // A frame's worth of work out of sight: once to warm up, then timed. The quality starts where
      // this graphics card can keep up, rather than coming down while someone watches.
      // The canvas is out of the page for now, so its box tells the shape.
      const { clientWidth = 1, clientHeight = 1 } = canvas.parentElement ?? {};
      aspect = clamp(clientWidth / Math.max(1, clientHeight), 0.25, 4);
      const [flowRows, powderRows, passes] = grids.medium;
      const pair = (rows: number): Pair => [
        field(Math.round(rows * aspect), rows),
        field(Math.round(rows * aspect), rows),
      ];
      const [small, large] = [pair(flowRows), pair(powderRows)];
      const work = () => {
        for (let i = 0; i < passes + 8; i++) change("press", small, {}, small[0]);
        for (let i = 0; i < 4; i++) change("scale", large, {});
        return cardDone(gl);
      };
      await work();
      const pace = Math.min(await work(), await work());
      eased = paces.filter((most) => pace > most).length;
      drop([...small, ...large]);
      // The look's own drawing is made ready too, or its first frame would wait for it on screen.
      surface.set({ uResolution: [canvas.width, canvas.height], uA: 0, uB: 1, uPx: 1 });
      surface.draw();
      await cardDone(gl);
    },
    colors: ({ color1, color2, color3 }) => [color1, color2, color3].map(tokenColor),
    prepare(scene) {
      const { seed, start: opening } = scene.settings;
      shapeUp(scene);
      const key = `${seed} ${opening}`;
      if (settled !== "" && !settled.startsWith(key)) begin(true);
      settled = key;
    },
    advance(seconds, scene) {
      late = seconds > 0.045 ? late + 1 : Math.max(0, late - 1);
      if (late > 8 && eased < 3) {
        [eased, late] = [eased + 1, 0];
        shapeUp(scene);
      }
      // Several steps make up for a long frame, unless they are what makes it long.
      const count = eased ? 1 : Math.max(1, Math.ceil(seconds * 30 - 1e-6));
      const moved = seconds * scene.settings.speed;
      if (moved <= 0) return;
      if (now.time === 0 && scene.settings.start === "none") {
        // A slow card gets it over a few frames, as all at once would hold the page up.
        if (eased) warming = 4;
        else runOn(scene);
      }
      const work = () => {
        if (warming > 0) {
          warming--;
          runOn(scene, 2);
        } else for (let i = 0; i < count; i++) step(scene, moved / count);
      };
      // The page waits for all a slow card was given before the frame, so there the water moves on
      // after it, and shows in the next.
      if (eased > 2) setTimeout(work);
      else work();
    },
    draw(scene) {
      const { settings: look, palette, still } = scene;
      if (!powder || !flow || gl.isContextLost()) return;
      if (still && !settled.endsWith("still")) {
        // The design as it lies at rest, at once; moving again lays it from the start.
        settled += "still";
        change("scale", powder, { uP: [0, 0, 0, 0] });
        change("scale", flow, { uP: [0, 0, 0, 0] });
        if (look.look === "ether") {
          now = start();
          runOn(scene);
        } else if (look.start === "bloom")
          for (let i = 0; i < 24; i++) bloom(powder, i / 24, (i + 1) / 24);
        else if (look.start === "rangoli") lay(look, powder, 1);
        begin(look.look !== "ether");
      }
      bind(powder[0].texture, flow[0].texture);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      surface.set({
        ...shaderUniforms(scene),
        uA: 0,
        uB: 1,
        uTexel: [1 / powder[0].width, 1 / powder[0].height],
        uTime: still ? 0 : now.time,
        uDark: palette.dark ? 1 : 0,
        uCount: 3,
        uColors: palette.colors.flat().map((channel) => channel / 255),
        uPointer: still ? [0, 0, 0] : now.shown,
        uLook: [look.glow, look.shading, look.grain, look.opacity],
        uFinish: [look.brightness, look.edgeFade],
        uUse: ["speed", "order", "shift", "rainbow"].indexOf(look.colorUse),
      });
      surface.draw();
    },
    press(x, y, { settings, width, height }) {
      if (settings.clickSplash) splash(x / width, 1 - y / height);
      return false;
    },
    act(name, { width, height }, at) {
      if (name === "splash") splash(at ? at.x / width : 0.5, at ? 1 - at.y / height : 0.5);
    },
    save: () => ({
      ...structuredClone(now),
      fields: flow && powder ? [read(flow[0]), read(powder[0])] : [],
    }),
    restore(saved, scene) {
      const { fields, ...moment } = saved as ReturnType<typeof start> & {
        fields: ReturnType<typeof read>[];
      };
      now = structuredClone(moment);
      shapeUp(scene);
      [flow, powder].forEach((pair, i) => {
        const was = fields[i];
        if (!pair || !was) return;
        gl.activeTexture(gl.TEXTURE0);
        const copy = field(was.width, was.height, was.values);
        run("scale", pair[0], [copy]);
        drop([copy]);
      });
    },
    release() {
      drop([...(flow ?? []), ...(press ?? []), ...(powder ?? []), ahead, spread]);
      flow = undefined;
      gl.deleteTexture(picture);
      program.release();
      surface.release();
    },
  };
};
