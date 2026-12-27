// A field of short, rounded dashes round a waving ring. Each dash is worked out on the graphics card
// from its number, so the whole field is one draw: those on the ring are long and bright and point
// at its middle, and away from it they shrink to dots and fade.
import { shaderProgram } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  waveCount,
} from "../../lib/light-pass/light-pass";
import { type LitLook, litPainter } from "./powder-drift-light.engine";

const mostDashes = 3000;
const blends = ["flow", "cone", "rings", "random"];

const place = `${lightKit}
uniform vec4 uRing, uWave, uDash;
uniform vec2 uGrid;
uniform float uBlend;
out vec2 vQ;
flat out vec3 vDash, vColor;
float shape(float a) { return 1.0 - abs(1.0 - 2.0 * fract(a)); }
void main() {
  int i = gl_VertexID / 6;
  float wide = uResolution.x / uResolution.y;
  int cols = int(uGrid.x), row = i / cols, col = i % cols;
  vec2 cell = vec2(wide / uGrid.x, 1.0 / uGrid.y);
  // A loose honeycomb, so nothing lies in a row.
  vec2 jitter = vec2(rnd(ivec3(i, 1, uSeed)), rnd(ivec3(i, 2, uSeed))) - 0.5;
  vec2 p = (vec2(col, row) + 0.5 + vec2(0.5 * float(row % 2), 0) + jitter * 0.7) * cell;
  vec2 d = p - uRing.xy;
  float far = length(d) + 1e-5, angle = atan(d.y, d.x);
  float spin = angle - uTime * 0.12 * uDash.w;
  float wave = uWave.x * (0.2 * sin(uWave.y * spin + uTime * uWave.z) + 0.08 * sin((uWave.y + 2.0) * spin - uTime * uWave.z * 0.7));
  float r = uRing.z * (1.0 + wave) * (1.0 + uDash.z * 0.09 * sin(uTime * 2.1));
  float g = (far - r) / uRing.w;
  // They crowd in toward the ring.
  far -= (far - r) * uDash.y * 0.45 * exp(-g * g * 0.3);
  g = (far - r) / uRing.w;
  float on = exp(-g * g * 1.6);
  // A click's wave runs out through them; the oldest fades before a newer one takes its place.
  float swell = 0.0;
  vec2 dir = d / length(d + 1e-5);
  for (int w = 0; w < ${waveCount}; w++) {
    vec3 c = uWaves[w];
    if (c.z <= 0.0) continue;
    float power = clamp(1.0 - c.z / 2.4, 0.0, 1.0);
    if (w == 0 && uWaves[${waveCount - 1}].z > 0.0) power *= smoothstep(0.48, 0.0, uWaves[${waveCount - 1}].z);
    float front = length(p - c.xy) - c.z * 0.55;
    swell += exp(-front * front / 0.0025) * power;
  }
  swell = min(swell, 1.2);
  p = uRing.xy + dir * far;
  float inside = smoothstep(-1.7, -1.0, g);
  float away = exp(-max(g, 0.0) * 0.45);
  float heat = min(1.0, on + swell * 0.8);
  float bright = inside * (heat + uDash.x * 0.55 * away * (1.0 - on));
  float px = uPx / uResolution.y;
  float width = uWave.w * px * (0.6 + 0.6 * heat);
  float len = uWave.w * px * 9.0 * heat * heat;
  int k = abs(gl_VertexID % 6 - 2);
  vec2 corner = vec2(k % 2, k / 2) * 2.0 - 1.0;
  vec2 q = corner * vec2(len * 0.5 + width + px, width + px);
  vec2 at = p + dir * q.x + vec2(-dir.y, dir.x) * q.y;
  gl_Position = vec4(at.x / wide * 2.0 - 1.0, 1.0 - at.y * 2.0, 0, bright > 0.004 ? 1.0 : 0.0);
  vQ = q / px;
  vDash = vec3(len * 0.5 / px, width / px, bright);
  // The colours run round the ring and flow, stand still round it, change across it, or are scattered.
  float hue = uBlend == 0.0 ? shape(angle / 6.2831853 + uTime * 0.04)
    : uBlend == 1.0 ? shape(angle / 6.2831853 + 0.25)
    : uBlend == 2.0 ? clamp(0.5 + g * 0.3, 0.0, 1.0)
    : rnd(ivec3(i, 3, uSeed));
  vColor = ramp(hue);
}`;

const shine = `${lightFragment}
in vec2 vQ;
flat in vec3 vDash, vColor;
void main() {
  // A capsule along the dash, smooth at its edge.
  vec2 q = vQ;
  q.x = max(abs(q.x) - vDash.x, 0.0);
  float a = clamp(vDash.y + 0.5 - length(q), 0.0, 1.0) * vDash.z;
  if (a < 0.003) discard;
  a = min(a, 1.0);
  vec3 c = mix(vColor, vec3(1), 0.25 * min(vDash.z, 1.0));
  o = uDark > 0.5 ? vec4(c * a, a) : vec4(vColor * 0.85 * a, a);
}`;

interface Ring {
  x: number;
  y: number;
  /** Seconds it has wandered by itself. */
  idle: number;
  placed: boolean;
}

const start = (): Ring => ({ x: 0, y: 0, idle: 0, placed: false });

const paintDashes = (gl: WebGL2RenderingContext) => {
  const program = shaderProgram(gl, shine, place);
  if (!program) return undefined;
  return {
    paint({ scene, now, seconds, use }: LightFrame<LitLook>, ring: Ring) {
      const { settings: look, width, height, still, coarse } = scene;
      const wide = width / height;
      const [mx, my] = [wide / 2, 0.5];
      const time = Math.min(seconds, 0.1);
      if (!still) ring.idle += time * look.speed;
      // Left alone it drifts on a slow loop round the middle, or rests there.
      const [rx, ry] = look.autoMove
        ? [
            mx + Math.sin(ring.idle * 0.23) * wide * 0.22,
            my + Math.sin(ring.idle * 0.31 + 1) * 0.16,
          ]
        : [mx, my];
      const near = still ? 0 : now.near;
      const [gx, gy] = [rx + (now.x - rx) * near, ry + (now.y - ry) * near];
      if (!ring.placed || still) [ring.x, ring.y, ring.placed] = [gx, gy, true];
      else {
        const follow = 1 - Math.exp(-time / 0.3);
        ring.x += (gx - ring.x) * follow;
        ring.y += (gy - ring.y) * follow;
      }
      const count = Math.min(mostDashes, Math.round(look.count * (coarse ? 0.5 : 1)));
      const cols = Math.max(1, Math.round(Math.sqrt(count * wide)));
      const rows = Math.max(1, Math.ceil(count / cols));
      const radius = look.ringRadius / height;
      use(program, {
        uRing: [ring.x, ring.y, radius, radius * (0.15 + look.ringWidth * 0.5)],
        uWave: [look.waveHeight, Math.round(look.waveCount), look.waveSpeed, look.size],
        uDash: [look.rest, look.ringPull, look.pulse, look.turn],
        uGrid: [cols, rows],
        uBlend: blends.indexOf(look.blendColors),
      });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, cols * rows * 6);
      gl.disable(gl.BLEND);
    },
    release: program.release,
  };
};

/** Draws the ring of dashes, or nothing without WebGL2. */
export const createDashes = litPainter(paintDashes, start, { rest: 20, gap: 0.5, floor: 0.75 });
