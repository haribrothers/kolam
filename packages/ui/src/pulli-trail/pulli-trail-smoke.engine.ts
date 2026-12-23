// Smoke on the graphics card: what the pointer gives off is carried by its own currents, which
// rise, curl and slow down. It is worked out on a grid of its own, a few px to a cell.
import { clamp, shaderProgram } from "../../lib/background/background";
import type { CreateTrail, TrailScene } from "./pulli-trail.engine";

const start = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uField;
uniform vec2 uSize;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float hills(vec2 p) { return 0.6 * noise(p) + 0.28 * noise(p * 2.1 + 5.2) + 0.12 * noise(p * 4.3 + 1.7); }
`;

/**
 * One step. The field holds how thick the smoke is, how fresh, and which way it goes, in px a
 * second with up as up. uFrom and uTo are where the pointer went; uPuff its radius, thickness and
 * whether a click puffs; uWind its speed.
 */
const flow = `${start}
uniform float uDt, uTime, uFade, uScale;
uniform vec2 uFrom, uTo, uWind;
uniform vec3 uPuff;
void main() {
  vec2 at = gl_FragCoord.xy;
  vec2 going = texture(uField, at / uSize).ba;
  vec4 s = texture(uField, (at - going * uDt / uScale) / uSize);
  vec2 p = at * uScale;
  // Currents that turn round on themselves: the slope of a hilly field, a quarter turned.
  vec2 q = p * 0.013 + vec2(0.0, -uTime * 0.42);
  float e = 0.08;
  float h = hills(q);
  vec2 curl = vec2(hills(q + vec2(0, e)) - h, h - hills(q + vec2(e, 0))) / e;
  float thick = clamp(s.r, 0.0, 1.0);
  s.ba += uDt * (curl * 520.0 * (0.25 + thick) + vec2(0.0, 150.0) * thick);
  s.ba *= exp(-uDt * 2.1);
  s.r *= exp(-uDt * uFade);
  s.r = max(0.0, s.r - uDt * 0.05);
  s.g *= exp(-uDt * uFade * 0.8);
  vec2 way = uTo - uFrom;
  float along = clamp(dot(p - uFrom, way) / max(dot(way, way), 1e-3), 0.0, 1.0);
  float away = length(p - uFrom - way * along);
  float give = exp(-away * away / (uPuff.x * uPuff.x)) * (0.75 + 0.5 * noise(p * 0.06 + uTime));
  s.r = min(1.6, s.r + give * uPuff.y * uDt);
  s.g = min(1.0, s.g + give * uPuff.y * uDt * 0.6);
  s.ba += give * (uWind * 0.35 * min(1.0, uDt * 14.0) + uPuff.z * normalize(p - uTo + 1e-3) * 420.0);
  vec2 rim = min(at, uSize - at);
  s.r *= smoothstep(0.0, 3.0, min(rim.x, rim.y));
  o = s;
}`;

/** The smoke as it is seen: soft, lit from above, with fine wisps in it, and cooling in colour. */
const show = `${start}
uniform vec3 uFresh, uOld, uLight;
uniform float uTime, uPx, uDark;
float thickAt(vec2 uv) {
  vec2 t = 0.75 / vec2(textureSize(uField, 0));
  return 0.25 * (texture(uField, uv + t).r + texture(uField, uv - t).r + texture(uField, uv + vec2(t.x, -t.y)).r + texture(uField, uv + vec2(-t.x, t.y)).r);
}
void main() {
  vec2 px = gl_FragCoord.xy / uPx;
  vec2 full = vec2(textureSize(uField, 0));
  vec2 uv = gl_FragCoord.xy / uPx / uSize;
  vec2 bend = vec2(noise(px * 0.045 + uTime * 0.3), noise(px * 0.045 + 9.0 - uTime * 0.25)) - 0.5;
  uv += bend * 5.0 / full;
  float d = thickAt(uv);
  if (d < 0.003) { o = vec4(0); return; }
  float above = thickAt(uv + vec2(1.2, 3.0) / full);
  float wisp = 0.72 + 0.56 * hills(px * vec2(0.05, 0.03) + vec2(0.0, -uTime * 0.8));
  float a = (1.0 - exp(-d * 2.3 * wisp)) * mix(0.74, 0.85, uDark);
  float lit = clamp(0.5 + (d - above) * 2.6, 0.0, 1.0);
  vec3 hue = mix(uOld, uFresh, smoothstep(0.02, 0.6, texture(uField, uv).g));
  hue = mix(hue, uLight, lit * mix(0.32, 0.42, uDark));
  hue = mix(hue, hue * 0.72, (1.0 - lit) * 0.6);
  a += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  o = vec4(hue * a, a);
}`;

/** Px to a cell of the grid. */
const scale = 4;

export const createSmoke: CreateTrail = (canvas) => {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return undefined;
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float"))
    return undefined;
  const [step, look] = [shaderProgram(gl, flow), shaderProgram(gl, show)];
  if (!step || !look) return undefined;
  let fields: { texture: WebGLTexture | null; buffer: WebGLFramebuffer | null }[] = [];
  let [cols, rows] = [0, 0];
  let now = 0;
  let time = 0;
  /** Seconds since any smoke was given off. */
  let quiet = 99;

  const drop = () => {
    for (const { texture, buffer } of fields) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
    }
    fields = [];
  };
  const wipe = () => {
    gl.clearColor(0, 0, 0, 0);
    for (const { buffer } of [...fields, { buffer: null }]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const share = (color: readonly number[]) => color.map((part) => part / 255);

  return {
    prepare({ width, height }) {
      const [w, h] = [Math.ceil(width / scale), Math.ceil(height / scale)];
      if (w === cols && h === rows) return;
      [cols, rows] = [w, h];
      drop();
      fields = [0, 1].map(() => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
        for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
        const buffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        return { texture, buffer };
      });
      wipe();
    },
    begin() {
      quiet = 0;
      wipe();
    },
    frame(scene: TrailScene, seconds) {
      if (gl.isContextLost()) return false;
      const { look: chosen, head, pointer, height, clicks, palette } = scene;
      time += seconds;
      const life = chosen.length * 1.5;
      const speed = Math.hypot(head.vx, head.vy);
      // It smoulders for a moment after the pointer stops.
      const giving = pointer.inside ? clamp(1 - pointer.rested / 0.4, 0, 1) : 0;
      const wide = chosen.size * 0.26;
      // As thick where the pointer went fast as where it went slowly: what each place gets is
      // spread over the time the pointer takes to pass it.
      const passing = 0.95 / ((2 * wide) / Math.max(speed, 1) + seconds);
      const burst = chosen.clickBurst ? clicks[0] : undefined;
      quiet = giving > 0 || burst ? 0 : quiet + seconds;
      const [from, to] = [fields[now], fields[1 - now]];
      if (!from || !to) return false;
      const up = (x: number, y: number): [number, number] => [x, height - y];
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.buffer);
      gl.viewport(0, 0, cols, rows);
      step.set({
        uField: 0,
        uSize: [cols, rows],
        uDt: seconds,
        uTime: time,
        uFade: 1.7 / life,
        uScale: scale,
        uFrom: up(burst?.x ?? head.px, burst?.y ?? head.py),
        uTo: up(burst?.x ?? head.x, burst?.y ?? head.y),
        uWind: [clamp(head.vx, -1400, 1400), clamp(-head.vy, -1400, 1400)],
        uPuff: [
          burst ? chosen.size * 0.5 : wide,
          burst ? 0.3 / seconds : giving * (2.5 + passing),
          burst ? 1 : 0,
        ],
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      now = 1 - now;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, to.texture);
      look.set({
        uField: 0,
        // The grid reaches a little past the edge, so its size in px is not quite the section's.
        uSize: [cols * scale, rows * scale],
        uPx: scene.ratio,
        uTime: time,
        uFresh: share(scene.color),
        uOld: share(scene.color2),
        uLight: share(palette.dark ? palette.text : palette.ground),
        uDark: palette.dark ? 1 : 0,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (quiet < life * 2.4) return true;
      wipe();
      return false;
    },
    release() {
      drop();
      step.release();
      look.release();
      queueMicrotask(() => {
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
  };
};
