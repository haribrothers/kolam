// The field under a lens: thousands of small dots, each moved, sized and lit where it stands, so
// they stay round and sharp however far the lens spreads them.
import {
  type BackgroundPainter,
  scatter,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import {
  hushKit,
  hushValues,
  lightFragment,
  lightKit,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { PulliFieldLook } from "./styles";

// The bend fades as e^-(r^p): flat in the middle, so the dots there spread evenly, then steep, so
// those round the rim crowd together, and gone at the edge. uBend: strength, p, twist and glow.
// With sparkle each dot twinkles at its own pace, and flares for a moment now and then.
const dotVertex = `${lightKit}${hushKit}
in vec3 aDot;
uniform vec4 uLens, uBend, uDot;
uniform vec2 uAlong, uSpark;
out vec4 vInk;
out float vSize;
void main() {
  vec2 p = aDot.xy;
  float own = aDot.z;
  float swell = 0.6 * sin(dot(p, vec2(0.011, 0.006)) - uTime * 1.6) + 0.4 * sin(dot(p, vec2(-0.005, 0.014)) - uTime * 1.1);
  p.y += swell * uDot.z;
  vec2 d = p - uLens.xy;
  float q = pow(length(d) / uLens.z, uBend.y);
  float s = exp(-q) * uLens.w;
  float turn = uBend.z * s * s;
  d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d * (1.0 + uBend.x * s);
  p = uLens.xy + d;
  float lit = s, ring = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 w = p - uWaves[i].xy * uDot.w;
    float far = (length(w) - uWaves[i].z * 420.0) / 46.0;
    float one = exp(-far * far - uWaves[i].z * 1.1);
    p += normalize(w + 1e-3) * one * 9.0;
    ring = max(ring, one);
  }
  float t = dot(aDot.xy / uDot.w - vec2(0.5 * uResolution.x / uResolution.y, 0.5), uAlong) + 0.5;
  float beat = sin(uTime * (0.7 + 1.6 * own) + own * 91.0);
  float flare = uSpark.x * pow(max(beat, 0.0), 12.0) * step(0.55, fract(own * 17.0));
  float shown = uSpark.x * 0.45 * beat;
  float h = hush(p);
  float white = max(smoothstep(0.3, 0.95, s) * 0.92, max(ring * 0.5, flare * 0.8)) * (1.0 - h);
  vInk = vec4(mix(ramp(t), uColors[3], white), clamp(uDot.y * (1.0 + shown + 0.35 * swell * step(0.5, uDot.z)) + lit + ring + flare, 0.0, 1.0) * (1.0 - 0.7 * h));
  vSize = uDot.x * (1.0 + uBend.w * s + 0.5 * ring + 0.7 * flare) * mix(1.0, 0.55 + 0.9 * own, uSpark.y) * uPx;
  gl_Position = vec4(p / uDot.w / vec2(uResolution.x / uResolution.y, 1.0) * vec2(2, -2) + vec2(-1, 1), 0, 1);
  gl_PointSize = vSize + 2.0;
}`;
const dotFragment = `${lightFragment}
in vec4 vInk;
in float vSize;
void main() {
  float far = length(gl_PointCoord - 0.5) * (vSize + 2.0);
  float a = clamp(0.5 * vSize + 0.5 - far, 0.0, 1.0) * vInk.a;
  o = vec4(vInk.rgb * a, a);
}`;
// The light the lens throws on the ground under it.
const groundFragment = `${lightFragment}${hushKit}
uniform vec4 uLens;
void main() {
  vec2 d = at() - uLens.xy;
  float a = uLens.w * exp(-dot(d, d) / (uLens.z * uLens.z)) * (1.0 - 0.8 * hush(at() * uResolution.y / uPx));
  o = vec4(uColors[2] * a, a);
}`;

/** The dots' places in px, each with a number of its own from 0 to 1. */
const placeDots = (
  arrangement: PulliFieldLook["arrangement"],
  gap: number,
  width: number,
  height: number,
): Float32Array => {
  const dots: number[] = [];
  const own = (salt: number) => scatter(dots.length / 3, salt);
  // A little past the edges, since a pinch draws dots in from there.
  const put = (x: number, y: number) => {
    if (Math.abs(x) < width / 2 + gap * 4 && Math.abs(y) < height / 2 + gap * 4)
      dots.push(width / 2 + x, height / 2 + y, own(3));
  };
  const far = Math.hypot(width, height) / 2 / gap + 5;
  if (arrangement === "spiral") {
    // Each dot a golden angle on from the last, as seeds sit in a sunflower.
    for (let i = 0; i < Math.PI * far * far; i++) {
      const r = gap * Math.sqrt(i / Math.PI);
      put(r * Math.cos(i * 2.39996323), r * Math.sin(i * 2.39996323));
    }
    return new Float32Array(dots);
  }
  const hexagon = arrangement === "hexagon" ? 1 : 0;
  const loose = arrangement === "scatter" ? 0.95 : 0;
  const most = Math.ceil(far * 1.08);
  for (let row = -most; row <= most; row++)
    for (let column = -most; column <= most; column++)
      put(
        (column + (row & hexagon) / 2) * gap * (1 + 0.07 * hexagon) + (own(1) - 0.5) * loose * gap,
        row * gap * (1 - 0.07 * hexagon) + (own(2) - 0.5) * loose * gap,
      );
  return new Float32Array(dots);
};

/** Draws the field under a lens, or nothing without WebGL2. */
export const createLens = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<PulliFieldLook> | undefined =>
  lightPainter<PulliFieldLook>(
    canvas,
    (gl) => {
      const dots = shaderProgram(gl, dotFragment, dotVertex);
      const ground = shaderProgram(gl, groundFragment);
      if (!dots || !ground) return undefined;
      const buffer = gl.createBuffer();
      let [count, zoom, placed] = [0, 0, ""];
      return {
        colors: ({ color1, color2, glowColor }) =>
          [color1, color2, glowColor, "foreground"].map(tokenColor),
        prepare({ settings: { arrangement, dotGap }, width, height, coarse }) {
          // A touch screen gets half as many. A new pixel ratio alone leaves them where they are.
          const gap = dotGap * (coarse ? 1.42 : 1);
          const key = [arrangement, gap, width, height].join();
          if (key === placed) return;
          placed = key;
          const places = placeDots(arrangement, gap, width, height);
          count = places.length / 3;
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, places, gl.STATIC_DRAW);
        },
        paint({ now, seconds, fresh, scene, sheet, use, cover }) {
          const { settings: look, palette, width, height, still } = scene;
          if (fresh) zoom = 0;
          zoom += ((now.held ? 1 : 0) - zoom) * (1 - Math.exp(-seconds * 6));
          // Left alone, the lens wanders round the middle.
          const here = smooth(now.near);
          const to = (rest: number, at: number) => rest + (at * height - rest) * here;
          const x = to(width * (0.5 + 0.27 * Math.cos(now.time * 0.21 - 4.2)), now.x);
          const y = to(height * (0.5 + 0.16 * Math.sin(now.time * 0.33 - 6.2)), now.y);
          // Holding brings the glass closer: it grows as well as bending harder.
          const size = Math.min(look.lensSize, Math.min(width, height) / 2) * (1 + 0.22 * zoom);
          const open = still ? 1 : smooth((now.age - 0.15) / 1.1);
          const pinched = look.lens === "pinch";
          const strong = look.lensStrength * (1 + 0.85 * zoom);
          const bend = pinched ? -Math.min(0.92, 0.62 * strong) : 1.1 * strong;
          // A stronger bend has to fade more gently, or the dots would pass each other at the rim.
          const power = pinched ? 3 : Math.min(3, 3.3 / bend ** 0.72);
          const glow = look.glow * (palette.dark ? 0.42 : 0.3) * (1 + 0.3 * zoom) * open;
          if (glow > 0) {
            use(ground, {
              ...hushValues(scene),
              uLens: [x / height, y / height, (size * 0.75 * look.glowSize) / height, glow],
            });
            cover(sheet);
          }
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
          const angle = (look.colorAngle * Math.PI) / 180;
          const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
          const long = Math.abs((ax * width) / height) + Math.abs(ay);
          use(dots, {
            ...hushValues(scene),
            uCount: 2,
            uLens: [x, y, size * 0.62, open],
            uBend: [
              bend,
              power,
              (look.twist * Math.PI * (1 + 0.5 * zoom)) / 180,
              pinched ? 0.35 : 1.15 * (1 + 0.6 * zoom),
            ],
            uDot: [look.dotSize, look.restOpacity, look.waveHeight, height],
            uAlong: [ax / long, ay / long],
            uSpark: [look.sparkle ? 1 : 0, look.arrangement === "scatter" ? 1 : 0],
          });
          gl.drawArrays(gl.POINTS, 0, count);
          gl.disableVertexAttribArray(0);
        },
        release() {
          gl.deleteBuffer(buffer);
          dots.release();
          ground.release();
        },
      };
    },
    { wave: 2.6, floor: 0.6, holds: ({ holdToZoom }) => holdToZoom },
  );
