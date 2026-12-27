// What the four styles share. A style draws itself, at as few pixels as it needs, and then goes to
// the box as it is or through an old curved screen: bulging glass, still scan lines, a fine pattern
// of dots, colour fringes and an afterglow. The pointer is a magnet held to that glass.
import { shaderProgram, tokenSeconds } from "../../lib/background/background";
import {
  bindSheets,
  type LightFrame,
  lightFragment,
  lightPainter,
  makeSheet,
  type Sheet,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { EmberFieldLook } from "./styles";

type Values = Record<string, number | readonly number[]>;
type Frame = LightFrame<EmberFieldLook>;

export interface EmberStyle {
  paint: string;
  /** A vertex shader of its own, for a style made of strips. */
  place?: string;
  /** How many strips it has, and the corners of each. */
  strips?: readonly [strips: number, corners: number];
  /** How many pixels it draws across and down; left out, as many as the box has. */
  size?(frame: Frame): readonly [number, number];
  /** Its pixels are meant to be seen, so they keep their edges. */
  blocks?: boolean;
  uniforms(frame: Frame): Values;
  /** How much of the afterglow there is just now, 0 to 1. */
  after?(): number;
  release?(): void;
}

// uGlass: how round, its corners, vignette, and 1 for the screen or 0 for none. uLines: scan lines'
// strength and number, pattern (0 none, 1 stripes, 2 dots, 3 slots) and its strength. uBeam: bloom,
// its size, fringe, interference. uGrid: the picture's own pixels, and 1 to keep their edges.
const glass = `${lightFragment}
uniform sampler2D uPicture;
uniform vec4 uGlass, uLines, uBeam;
uniform vec3 uGrid;
vec4 look(vec2 uv) {
  if (uGrid.z > 0.5) {
    // Each block keeps its edges, one pixel soft, so they never shimmer.
    vec2 g = uv * uGrid.xy;
    vec2 f = fract(g) - 0.5;
    vec2 per = max(fwidth(uv * uGrid.xy), 1e-4);
    uv = (floor(g) + 0.5 + sign(f) * clamp((abs(f) - 0.5) / min(per, 1.0) + 0.5, 0.0, 0.5)) / uGrid.xy;
  }
  return texture(uPicture, uv);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  if (uGlass.w < 0.5) { o = look(uv); return; }
  float aspect = uResolution.x / uResolution.y;
  vec2 c = uv * 2.0 - 1.0;
  c *= 1.0 + uGlass.x * 0.16 * (c.yx * c.yx) + uGlass.x * 0.02;
  // How far inside the glass it is, with rounded corners.
  vec2 half_ = vec2(aspect, 1.0);
  float round_ = 0.02 + 0.2 * uGlass.y + 0.75 * uGlass.y * uGlass.y;
  vec2 k = abs(c * half_) - half_ + round_;
  float inside = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - round_;
  float seen = smoothstep(0.008, -0.012, inside);
  if (seen <= 0.0) { o = vec4(0); return; }
  uv = c * 0.5 + 0.5;
  vec2 p = vec2(uv.x * aspect, 1.0 - uv.y);
  vec2 d = p - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach * 2.2)) * uPointer.z;
  float a = near * 1.3;
  p = uPointer.xy + mat2(cos(a), sin(a), -sin(a), cos(a)) * d * (1.0 - 0.3 * near);
  uv = vec2(p.x / aspect, 1.0 - p.y);
  // Weak reception pushes rows aside, slowly, in bands that drift up the screen.
  float row = floor(uv.y * 90.0);
  float band = pow(max(0.5 + 0.5 * sin(uv.y * 5.0 - uTime * 0.5), 0.0), 8.0);
  uv.x += uBeam.w * (0.06 * band * (rnd(ivec3(int(row), int(uTime * 1.5), 5)) - 0.5) + 0.007 * sin(uv.y * 34.0 + uTime * 0.9));
  float split = uBeam.z * (0.006 + 0.008 * dot(c, c)) + near * 0.012;
  vec4 mid = look(uv);
  vec4 s = vec4(look(uv + vec2(split, 0)).r, mid.g, look(uv - vec2(split, 0)).b, mid.a);
  vec4 spill = vec4(0);
  vec2 wide = vec2(1.0 / aspect, 1.0) * (0.004 + 0.075 * uBeam.y);
  for (int i = 0; i < 6; i++) {
    float t = float(i) * 1.0472 + 0.3;
    spill += texture(uPicture, uv + vec2(cos(t), sin(t)) * wide * (i % 2 == 0 ? 1.0 : 0.5)) / 6.0;
  }
  s = uDark > 0.5 ? s + spill * uBeam.x * 0.8 : s + spill * uBeam.x * 0.5 * (1.0 - s.a);
  // The lines and the pattern belong to the glass, so they never move.
  float every = uv.y * uLines.y;
  float fine = smoothstep(0.9, 0.4, fwidth(uv.y * uLines.y));
  float keep = 1.0 - uLines.x * 0.75 * mix(0.5, pow(max(0.5 + 0.5 * cos(every * TAU), 0.0), 1.5), fine);
  vec2 g = gl_FragCoord.xy / max(uPx, 1.0);
  vec3 mask = vec3(1);
  if (uLines.z > 0.5) {
    float cell = uLines.z > 1.5 && uLines.z < 2.5 ? mod(floor(g.y / 3.0), 2.0) * 1.5 : uLines.z > 2.5 ? mod(floor(g.x / 3.0), 2.0) * 2.0 : 0.0;
    float third = mod(floor(g.x + (uLines.z < 2.5 ? cell : 0.0)), 3.0);
    mask = vec3(third < 0.5, third > 0.5 && third < 1.5, third > 1.5) * 1.7 + 0.25;
    if (uLines.z > 1.5) mask *= 1.0 - 0.6 * step(mod(g.y + cell, uLines.z > 2.5 ? 4.0 : 3.0), 0.9);
    mask = mix(vec3(1), mask, uLines.w * 0.8);
  }
  float shade = keep * (1.0 - uGlass.z * 0.75 * smoothstep(0.4, 1.9, dot(c, c))) * seen;
  if (uDark > 0.5) {
    // A trace of light on the glass itself shows how it bulges.
    vec3 sheen = mix(uColors[0], vec3(1), 0.3) * (0.035 + 0.06 * (1.0 - smoothstep(0.0, 1.7, length(c - vec2(-0.5, 0.6)))));
    o = vec4((s.rgb * mask * (1.0 + 0.5 * uLines.x) + sheen) * shade, 0);
  } else {
    float alpha = s.a * shade;
    vec3 ink = s.rgb / max(s.a, 1e-3);
    o = vec4(min(ink * mix(vec3(1), mask, 0.6), 1.0) * alpha, alpha);
  }
}`;

// What was lit a moment ago goes on glowing, dimmer.
const after = `#version 300 es
precision highp float;
uniform sampler2D uBefore, uPicture;
uniform vec2 uSize;
uniform float uKeep;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  o = max(texture(uPicture, uv), texture(uBefore, uv) * uKeep - 0.003);
}`;

const patterns = ["none", "stripes", "dots", "slots"];

/** Draws a style, or nothing without WebGL2. */
export const emberPainter = (canvas: HTMLCanvasElement, colors: number, style: EmberStyle) =>
  lightPainter<EmberFieldLook>(
    canvas,
    (gl) => {
      const program = shaderProgram(gl, style.paint, style.place);
      const show = shaderProgram(gl, glass);
      const fade = shaderProgram(gl, after);
      if (!program || !show || !fade) return undefined;
      let sheets: Sheet[] = [];
      return {
        colors: (look) =>
          [look.color, look.color2, look.color3, look.color4, look.color5]
            .slice(0, colors)
            .filter((color) => color !== "transparent")
            .map(tokenColor),
        paint(frame) {
          const { now, scene, use, sheet, seconds, fresh, cover } = frame;
          const { settings: look, still } = scene;
          const crt = look.finish === "crt" || look.style === "screen";
          const [w, h] = (style.size?.(frame) ?? [sheet.width, sheet.height]).map((side) =>
            Math.max(8, Math.round(side)),
          ) as [number, number];
          const straight = !crt && !style.size;
          if (!straight && (sheets[0]?.width !== w || sheets[0].height !== h)) {
            for (const old of sheets) old.release();
            sheets = [0, 1, 2].map(() => makeSheet(gl, w, h));
          }
          const picture = straight ? sheet : (sheets[0] as Sheet);
          const took = tokenSeconds(canvas, "--duration-trace", 1.2) * 1.3;
          gl.bindFramebuffer(gl.FRAMEBUFFER, picture.buffer);
          gl.viewport(0, 0, w, h);
          gl.clear(gl.COLOR_BUFFER_BIT);
          use(program, {
            uResolution: [w, h],
            uPx: (scene.ratio * h) / sheet.height,
            uDraw: still || !look.entrance ? 1 : 1 - (1 - Math.min(1, now.age / took)) ** 2,
            ...style.uniforms(frame),
          });
          if (style.strips) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, style.strips[1], style.strips[0]);
            gl.disable(gl.BLEND);
          } else gl.drawArrays(gl.TRIANGLES, 0, 3);
          if (straight) return;

          let shown = picture;
          if (crt && look.afterglow > 0) {
            const [, before, next] = sheets as [Sheet, Sheet, Sheet];
            bindSheets(gl, before.texture, picture.texture);
            // A frame that follows on from nothing has no glow left, so a still one is always the same.
            const keep = fresh
              ? 0
              : Math.exp(-seconds / (0.03 + 0.7 * look.afterglow ** 2)) * (style.after?.() ?? 1);
            fade.set({ uBefore: 0, uPicture: 1, uSize: [w, h], uKeep: keep });
            cover(next);
            sheets = [picture, next, before];
            shown = next;
          }
          bindSheets(gl, shown.texture);
          use(show, {
            uPicture: 0,
            uGlass: [look.roundScreen, look.corners, look.vignette, crt ? 1 : 0],
            uLines: [
              look.screenLines,
              look.screenLineCount,
              patterns.indexOf(look.screenPattern),
              look.patternStrength,
            ],
            uBeam: [look.bloom, look.bloomSize, look.fringe, look.interference],
            uGrid: [w, h, style.blocks ? 1 : 0],
          });
          cover(sheet);
        },
        release() {
          for (const old of sheets) old.release();
          for (const one of [program, show, fade]) one.release();
        },
      };
    },
    { wave: 3 },
  );
