// A drop of liquid on the graphics card. It is a chain of balls that melt into one shape: it
// stretches as it is pulled, and a click throws droplets out of it. What it is made of is its
// surface: how it bends the light round it, and how much of the page shows through.
import { clamp, scatter, shaderProgram } from "../../lib/background/background";
import { type CreateTrail, makeChain, type Spot } from "./pulli-trail.engine";

const links = 9;
const most = 24;

const drop = `#version 300 es
precision highp float;
out vec4 o;
uniform vec3 uBalls[${most}];
uniform int uCount, uLinks, uFinish;
uniform float uPx, uMelt, uSize, uTime;
uniform vec2 uLean;
uniform vec3 uColor, uColor2, uGround, uText;
uniform float uDark;
/** How far a point is from the surface, in px, below 0 inside, with the balls melted together. */
float surface(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < uCount; i++) {
    vec3 ball = uBalls[i];
    if (i < uLinks) {
      // The body is rounded from one ball to the next, or a stretched one would look like beads.
      vec3 next = uBalls[i + 1];
      vec2 way = next.xy - ball.xy;
      ball = mix(ball, next, clamp(dot(p - ball.xy, way) / max(dot(way, way), 1e-3), 0.0, 1.0));
    }
    sum += exp(-(length(p - ball.xy) - ball.z) / uMelt);
  }
  return -log(max(sum, 1e-12)) * uMelt;
}
/** The room the drop stands in, for its shine to show: a window above, a floor, and the dark between. */
vec3 room(vec3 r) {
  float sky = smoothstep(-0.05, 0.9, r.y);
  vec3 c = mix(vec3(0.16), vec3(0.93), sky);
  c = mix(c, vec3(0.05), smoothstep(0.16, 0.0, abs(r.y - 0.04 + 0.12 * sin(r.x * 3.0))) * 0.9);
  c = mix(c, vec3(0.62), smoothstep(-0.15, -0.75, r.y));
  c += vec3(1.0) * smoothstep(0.16, 0.02, abs(r.x + 0.42)) * smoothstep(0.1, 0.35, r.y);
  c += vec3(0.5) * smoothstep(0.16, 0.0, abs(r.x - 0.6)) * smoothstep(-0.1, 0.3, r.y);
  return c;
}
void main() {
  vec2 p = gl_FragCoord.xy / uPx;
  float d = surface(p);
  float alpha = clamp(0.5 - d * uPx, 0.0, 1.0);
  if (alpha <= 0.0) { o = vec4(0); return; }
  // The slope is taken over a few px, which rounds off the ridge along a stretched middle.
  float h = 1.0 + 0.6 * uMelt * smoothstep(0.0, uMelt * 1.5, -d);
  vec2 slope = vec2(surface(p + vec2(h, 0)) - surface(p - vec2(h, 0)), surface(p + vec2(0, h)) - surface(p - vec2(0, h))) / (2.0 * h);
  // It stands up from the page like a bead: steep at its rim and flat in the middle.
  float deep = clamp(-d / (uSize * 0.36), 0.0, 1.0);
  float flat_ = 1.0 - (1.0 - deep) * (1.0 - deep);
  float rim = 1.0 - deep;
  vec3 n = normalize(vec3(slope * rim * 1.25, sqrt(max(0.02, flat_))));
  vec3 bounce = reflect(vec3(0, 0, -1), n);
  bounce.xy += uLean;
  float edge = pow(1.0 - n.z, 2.0);
  vec3 light = normalize(vec3(-0.45, 0.75, 0.6));
  float gleam = pow(max(dot(n, normalize(light + vec3(0, 0, 1))), 0.0), 90.0);
  vec3 c;
  if (uFinish == 0) {
    c = room(bounce);
    c *= mix(vec3(1.0), mix(uColor, uColor2, 0.5 + 0.5 * bounce.x) * 1.25, 0.18 + 0.4 * edge);
    c += gleam * 0.8;
  } else if (uFinish == 1) {
    float inner = smoothstep(0.0, 0.9, dot(n.xy, vec2(0.35, -0.75)) + 0.35);
    c = mix(uColor * 0.82, mix(uColor, uColor2, 0.3) * 1.18 + 0.12, inner);
    c = mix(c, uColor * 0.55, edge * 0.55);
    c += 0.25 * smoothstep(0.55, 0.95, bounce.y) * smoothstep(0.1, 0.5, deep) + gleam;
    alpha *= mix(0.74, 0.95, edge);
  } else if (uFinish == 2) {
    float turn = n.x * 0.9 + n.y * 0.7 + 0.35 * edge + uLean.x + uTime * 0.05;
    vec3 play = 0.5 + 0.5 * cos(6.2832 * (turn + vec3(0.0, 0.33, 0.67)));
    vec3 body = mix(vec3(0.96, 0.94, 0.92), mix(uColor, uColor2, 0.5 + 0.5 * n.x), 0.16);
    c = body * (0.72 + 0.32 * smoothstep(-0.7, 0.8, dot(n, light)));
    c = mix(c, c * (0.62 + 0.6 * play), 0.4 + 0.4 * edge);
    c += gleam * 0.7;
  } else {
    vec3 ink = mix(uText, uGround, uDark);
    c = mix(ink * 0.55, uColor * 0.5, 0.25 + 0.5 * edge);
    c += 0.32 * room(bounce) * edge + gleam * 0.9 + 0.12 * uColor2 * smoothstep(0.3, 0.9, bounce.y);
  }
  c = clamp(c, 0.0, 1.0);
  o = vec4(c * alpha, alpha);
}`;

interface Droplet extends Spot {
  vx: number;
  vy: number;
  radius: number;
  age: number;
}

const finishes = { chrome: 0, jelly: 1, pearl: 2, ink: 3 };

export const createBlob: CreateTrail = (canvas) => {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  const program = gl && shaderProgram(gl, drop);
  if (!gl || !program) return undefined;
  const chain = makeChain(links);
  let droplets: Droplet[] = [];
  let shown = 0;
  let room = 1;
  let time = 0;
  let splashed = 0;
  const share = (color: readonly number[]) => color.map((part) => part / 255);
  const splashSeconds = 0.75;

  return {
    begin({ head }) {
      chain.gather(head);
      shown = 0;
    },
    frame(scene, seconds) {
      if (gl.isContextLost()) return false;
      const { look, head, pointer, clicks, height, palette, ratio, target } = scene;
      time += seconds;
      const stays = pointer.inside && pointer.rested < 0.35;
      shown = clamp(shown + (stays ? seconds / 0.16 : -seconds / look.length), 0, 1);
      // Over a button it draws itself in, so what the button says can still be read.
      room += ((target ? 0.42 : 1) - room) * (1 - Math.exp(-seconds * 12));
      chain.trail(head, seconds, 0.18, 0.6);
      for (const click of clicks) {
        shown = 1;
        for (let i = 0; i < 11; i++) {
          const seed = splashed++;
          const turn = ((i + scatter(seed, 1) * 0.7) / 11) * Math.PI * 2;
          const fast = look.size * (4 + 5 * scatter(seed, 2));
          droplets.push({
            ...click,
            vx: Math.cos(turn) * fast + head.vx * 0.15,
            vy: Math.sin(turn) * fast + head.vy * 0.15,
            radius: look.size * (0.07 + 0.1 * scatter(seed, 3)),
            age: 0,
          });
        }
      }
      droplets = droplets
        .filter((one) => {
          one.age += seconds;
          const slow = Math.exp(-seconds * 4.5);
          one.vx *= slow;
          one.vy = one.vy * slow + 260 * seconds;
          one.x += one.vx * seconds;
          one.y += one.vy * seconds;
          return one.age < splashSeconds;
        })
        .slice(-(most - links - 1));

      // It pops up a little too big and goes in small.
      const size = shown * (1 + 0.35 * Math.sin(shown * Math.PI)) * room;
      const radius = (look.size / 2) * size;
      const reach = chain.reach();
      // Pulled long it gets thinner, as there is only so much of it.
      const thin = 1 / Math.sqrt(1 + reach / (look.size * 2.2));
      const melt = Math.max(1.5, look.size * 0.12 * size);
      // Balls in one place add up to a bigger one, so each is smaller while they are together.
      const spare = melt * Math.log(1 + links * Math.exp(-reach / (radius + 1)));
      const balls = [head, ...chain.points].map((point, i) => {
        const at = i / links;
        return [
          point.x,
          height - point.y,
          Math.max(0.2, radius - spare) * thin * (1 - 0.6 * at * Math.min(1, reach / look.size)),
        ];
      });
      for (const one of droplets)
        balls.push([one.x, height - one.y, one.radius * (1 - (one.age / splashSeconds) ** 2)]);
      const body = radius > 0.3 ? links + 1 : 0;
      const seen = balls.filter((ball, i) => (i > links ? (ball[2] ?? 0) > 0.3 : body > 0));

      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (seen.length > 0) {
        // Only the box the drop is in is drawn, so a wide section costs no more than a small one.
        const pad = 6 + melt * 3;
        const side = (pick: (ball: number[]) => number, of: (...all: number[]) => number) =>
          of(...seen.map(pick)) * ratio;
        const left = Math.floor(side(([x = 0, , r = 0]) => x - r - pad, Math.min));
        const right = Math.ceil(side(([x = 0, , r = 0]) => x + r + pad, Math.max));
        const low = Math.floor(side(([, y = 0, r = 0]) => y - r - pad, Math.min));
        const high = Math.ceil(side(([, y = 0, r = 0]) => y + r + pad, Math.max));
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(left, low, right - left, high - low);
        program.set({
          uBalls: seen.flat(),
          uCount: seen.length,
          uLinks: Math.max(0, body - 1),
          uFinish: finishes[look.finish],
          uPx: ratio,
          uMelt: melt,
          uSize: look.size * Math.max(0.2, size),
          uTime: time,
          uLean: [clamp(head.vx / 2600, -0.35, 0.35), clamp(-head.vy / 2600, -0.35, 0.35)],
          uColor: share(scene.color),
          uColor2: share(scene.color2),
          uGround: share(palette.ground),
          uText: share(palette.text),
          uDark: palette.dark ? 1 : 0,
        });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      return shown > 0 || droplets.length > 0;
    },
    release() {
      program.release();
      queueMicrotask(() => {
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
  };
};
