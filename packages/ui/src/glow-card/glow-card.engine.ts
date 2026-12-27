// The pulli light: thousands of tiny dots that open over a card in a wave and twinkle, with a faint
// light under the pointer. All of it stays behind the card's text, and softer there.
import {
  type BackgroundPainter,
  type BackgroundScene,
  scatter,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import { lightFragment, lightKit, lightPainter, noiseKit } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import { type QuietRect, quietBoxes } from "../../system/quiet-zone";
import type { GlowCardDots } from "./styles";

// Every dot has a size, a brightness, a colour and a pace of its own. uFront: where the wave started,
// how far it has come and how soft its edge is, with some dots ahead of it and some
// behind. uDot: size, shape, swell and how much it twinkles.
const dotVertex = `${lightKit}${noiseKit}
in vec4 aDot;
uniform vec4 uFront, uDot;
uniform vec3 uMiddle;
out vec4 vInk;
out float vSize;
void main() {
  vec2 p = aDot.xy;
  float a = aDot.z, b = aDot.w, high = uMiddle.y;
  vec2 d = p / high - uPointer.xy;
  float near = min(uPointer.z, 1.0) * exp(-dot(d, d) / (uReach * uReach));
  float ring = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float far = (distance(p, uWaves[i].xy * high) - uWaves[i].z * 340.0) / 30.0;
    ring = max(ring, exp(-far * far - uWaves[i].z * 1.4));
  }
  float far = distance(p, uFront.xy) + (a - 0.5) * uFront.w * 0.7;
  float open = smoothstep(uFront.z, uFront.z - uFront.w, far);
  float edge = open * (1.0 - open) * 4.0;
  float beat = 0.5 + 0.5 * sin(uTime * (0.8 + 2.4 * b) + a * 60.0);
  float drift = soft(p / 46.0 + vec2(uTime * 0.16, -uTime * 0.1), 1);
  float light = (0.24 + 1.1 * a * a) * mix(1.0, beat, uDot.w) * (0.45 + 1.5 * drift);
  vec2 m = abs(p - 0.5 * uMiddle.xy) / (0.5 * uMiddle.xy);
  light *= mix(1.0, smoothstep(0.25, 1.0, max(m.x, m.y)), uMiddle.z);
  light = min((light * (1.0 + 1.2 * uDot.z * near) + 0.35 * uDot.z * near * a + ring * (0.4 + 0.6 * b) + 0.9 * edge * (0.25 + 0.75 * b)) * open, 1.0);
  vec3 c = ramp(clamp(drift * 1.5 - 0.35 + (b - 0.5) * 0.5, 0.0, 1.0));
  vInk = vec4(mix(c, uDark > 0.5 ? vec3(1) : c * 0.6, max(0.55 * max(near * uDot.z * a, ring * b), 0.45 * edge * b)), light);
  vSize = uDot.x * (0.55 + 0.75 * b) * (0.4 + 0.6 * open) * (1.0 + 0.8 * uDot.z * near + 0.6 * ring) * uPx;
  gl_Position = vec4(p / uMiddle.xy * vec2(2, -2) + vec2(-1, 1), 0, 1);
  gl_PointSize = vSize + 2.0;
}`;
const dotFragment = `${lightFragment}
uniform vec4 uDot;
in vec4 vInk;
in float vSize;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5) * (vSize + 2.0);
  float far = uDot.y < 0.5 ? length(q) : uDot.y < 1.5 ? max(q.x, q.y) * 1.12 : (q.x + q.y) * 0.8;
  float a = clamp(0.5 * vSize + 0.5 - far, 0.0, 1.0) * vInk.a;
  o = vec4(vInk.rgb * a, a);
}`;
const lightShader = `${lightFragment}
uniform vec4 uLamp;
void main() {
  vec2 d = at() - uLamp.xy;
  float a = uLamp.w * exp(-dot(d, d) / (uLamp.z * uLamp.z));
  o = vec4(uColors[3] * a, a);
}`;

/** Where the card's words and controls are. The shader takes four places, so the closest share one. */
const textPlaces = (card: HTMLElement): QuietRect[] => {
  const { left, top } = card.getBoundingClientRect();
  const range = document.createRange();
  const places = [...card.children]
    .filter((child) => !child.matches("[aria-hidden=true]"))
    .flatMap((child) => quietBoxes(child, range))
    .filter(({ width, height }) => width > 0 && height > 0)
    .map((box) => ({
      left: box.left - left - 4,
      top: box.top - top - 2,
      right: box.right - left + 4,
      bottom: box.bottom - top + 2,
    }));
  const joined = (a: QuietRect, b: QuietRect) => ({
    left: Math.min(a.left, b.left),
    top: Math.min(a.top, b.top),
    right: Math.max(a.right, b.right),
    bottom: Math.max(a.bottom, b.bottom),
  });
  const area = (one: QuietRect) => (one.right - one.left) * (one.bottom - one.top);
  while (places.length > 4) {
    let best = { i: 0, j: 1, waste: Number.POSITIVE_INFINITY };
    for (const [i, a] of places.entries())
      for (const [j, b] of places.entries()) {
        const waste = area(joined(a, b)) - area(a) - area(b);
        if (j > i && waste < best.waste) best = { i, j, waste };
      }
    const [b] = places.splice(best.j, 1);
    places[best.i] = joined(places[best.i] as QuietRect, b as QuietRect);
  }
  return places;
};

/** Draws the pulli light, or nothing without WebGL2. */
export const createPulli = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<GlowCardDots> | undefined => {
  const painter = lightPainter<GlowCardDots>(
    canvas,
    (gl) => {
      const dots = shaderProgram(gl, dotFragment, dotVertex);
      const lamp = shaderProgram(gl, lightShader);
      if (!dots || !lamp) return undefined;
      const buffer = gl.createBuffer();
      let [made, count, spread] = ["", 0, 0];
      let from: readonly number[] = [0.5, 0.5];
      return {
        colors: ({ color1, color2, color3, lamp }) =>
          [color1, color2, color3, lamp].map(tokenColor),
        prepare({ settings: { dotGap }, width, height, coarse }) {
          const key = [dotGap, width, height].join();
          if (key === made) return;
          made = key;
          // A touch screen gets half as many.
          const gap = dotGap * (coarse ? 1.42 : 1);
          const [columns, rows] = [Math.ceil(width / gap), Math.ceil(height / gap)];
          count = columns * rows;
          const places = new Float32Array(count * 4);
          for (let i = 0; i < count; i++)
            places.set(
              [
                width / 2 + ((i % columns) - (columns - 1) / 2) * gap,
                height / 2 + (Math.floor(i / columns) - (rows - 1) / 2) * gap,
                scatter(i, 1),
                scatter(i, 2),
              ],
              i * 4,
            );
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, places, gl.STATIC_DRAW);
        },
        paint({ now, seconds, scene, sheet, use, cover }) {
          const { settings: look, width, height, still } = scene;
          // It starts from a new place only when nothing or everything shows, so it never jumps.
          if (spread === 0 || spread === 1) from = look.at;
          const step = seconds / look.spreadTime;
          spread = still
            ? Number(look.open)
            : Math.min(1, Math.max(0, spread + (look.open ? step : -step)));
          const [x = 0, y = 0] = [(from[0] ?? 0.5) * width, (from[1] ?? 0.5) * height];
          const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
          const edge = Math.max(60, far * 0.4);
          const here = smooth(now.near);
          const strong = look.intensity * smooth(spread);
          use(lamp, {
            uLamp: [
              (width / height) * 0.5 * (1 - here) + now.x * here,
              0.5 * (1 - here) + now.y * here,
              (look.glowSize / 100) * Math.max(0.6, (0.5 * width) / height),
              strong,
            ],
          });
          cover(sheet);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
          use(dots, {
            uCount: 3,
            uReach: 80 / height,
            uFront: [x, y, smooth(spread) * (far + edge * 1.4), edge],
            uDot: [
              look.dotSize,
              ["circle", "square", "diamond"].indexOf(look.dotShape),
              look.swell,
              still ? 0 : look.twinkle,
            ],
            uMiddle: [width, height, look.middleFade],
          });
          gl.drawArrays(gl.POINTS, 0, count);
          gl.disableVertexAttribArray(0);
        },
        release() {
          gl.deleteBuffer(buffer);
          dots.release();
          lamp.release();
        },
      };
    },
    { wave: 2 },
  );
  if (!painter) return undefined;
  let [places, draws]: [QuietRect[], number] = [[], 0];
  return {
    ...painter,
    draw(scene: BackgroundScene<GlowCardDots>) {
      const card = canvas.parentElement?.parentElement;
      // The card's words may move while it is open, so they are looked for a few times a second.
      if (card && (scene.still || draws++ % 15 === 0)) places = textPlaces(card);
      painter.draw({
        ...scene,
        quiet: {
          props: { quietZone: "soft", quietPadding: 2, quietFeather: 40, quietShape: "box" },
          rects: places,
        },
      });
    },
  };
};
