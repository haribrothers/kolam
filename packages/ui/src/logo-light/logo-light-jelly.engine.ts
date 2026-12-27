// The logo as jelly, on the graphics card: rounded like a cushion and lit from above, with light
// coming through its lower side. It gives under the pointer, stretches when it is pulled, and
// wobbles on springs until it has calmed down, when the drawing stops.
import { type Rgb, shaderPicture, shaderSurface } from "../../lib/background/background";
import { readSpringToken } from "../../system/spring-curve";
import { type CreateShapeDrawing, reliefOf, reliefTexture } from "./logo-light-shape.engine";

const jelly = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uRelief, uShape;
uniform vec2 uSize, uLogo, uAt, uFrom, uPull, uSway;
uniform float uPx, uSpill, uThick, uStrength, uRadius, uDent, uGrow, uDark;
uniform vec3 uColor, uColor2;
/** Where the jelly that is now at a point rests when nothing touches it. */
vec2 home(vec2 p) {
  vec2 middle = uLogo * 0.5;
  p = middle + (p - middle) / uGrow;
  // It sways as a whole, more the further it is from its foot.
  p -= uSway * (1.0 - p.y / uLogo.y) * 0.6 + uSway * 0.25;
  vec2 held = p - uFrom - uPull * 0.6;
  p -= uPull * exp(-dot(held, held) / (uRadius * uRadius));
  // Pressed, it swells away from the finger.
  vec2 to = p - uAt;
  p -= to * uDent * 0.2 * exp(-dot(to, to) / (uRadius * uRadius * 0.45));
  return p;
}
vec4 relief(vec2 h) { return texture(uRelief, (h + uSpill) / uSize); }
float heightAt(vec2 p) {
  vec2 h = home(p);
  vec2 to = h - uAt;
  return relief(h).g * uThick - uDent * uThick * 0.75 * exp(-dot(to, to) / (uRadius * uRadius * 0.16));
}
float coverAt(vec2 h) {
  vec2 uv = h / uLogo;
  vec2 in_ = step(vec2(0), uv) * step(uv, vec2(1));
  return texture(uShape, uv).a * in_.x * in_.y;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx - uSpill;
  vec2 h = home(p);
  float cover = coverAt(h);
  vec4 r = relief(h);
  // What it throws on the page: a soft shade, warmed by the light that came through it.
  float shade = relief(home(p - vec2(0.0, 5.0 + uThick * 0.18))).b;
  vec3 thrown = mix(uColor * 0.45, vec3(0), uDark);
  float dim = shade * mix(0.3, 0.5, uDark) * (1.0 - cover);
  vec4 page = vec4(thrown * dim, dim);
  if (cover < 0.004) { o = page; return; }
  float s = 1.2;
  vec2 slope = vec2(heightAt(p + vec2(s, 0)) - heightAt(p - vec2(s, 0)), heightAt(p + vec2(0, s)) - heightAt(p - vec2(0, s))) / (2.0 * s);
  float puff = mix(0.55, 1.0, min(1.0, uStrength));
  vec3 n = normalize(vec3(-slope * puff, 0.75));
  vec3 key = normalize(vec3(-0.5, -0.85, 0.75));
  float lit = dot(n, key);
  vec3 hue = mix(uColor, uColor2, smoothstep(0.1, 1.0, h.y / uLogo.y) * 0.35);
  vec3 c = hue * mix(0.62, 1.12, smoothstep(-0.35, 0.95, lit));
  // Light that went in at the top comes out below, paler and softer.
  float through = smoothstep(0.1, 0.95, dot(n, normalize(vec3(0.35, 0.9, 0.35))));
  c = mix(c, mix(hue, vec3(1), 0.45), through * 0.6);
  // Thin near its rim, so more of the light gets through there.
  c = mix(c, hue * 1.15 + 0.06, (1.0 - r.g) * 0.35);
  vec3 half_ = normalize(key + vec3(0, 0, 1));
  float shine = dot(n, half_);
  c += vec3(1) * (0.75 * smoothstep(0.972, 0.992, shine) + 0.16 * smoothstep(0.86, 0.99, shine));
  // The hollow under the finger is a little darker.
  vec2 to = h - uAt;
  c *= 1.0 - 0.16 * uDent * exp(-dot(to, to) / (uRadius * uRadius * 0.12));
  c = clamp(c, 0.0, 1.0);
  o = vec4(c, 1.0) * cover + page * (1.0 - cover);
}`;

/** Something on a spring: where it is, how fast it goes, and where it is drawn to. */
const spring = () => ({ at: 0, speed: 0 });
type Sprung = ReturnType<typeof spring>;

export const createJelly: CreateShapeDrawing = (canvas) => {
  const surface = shaderSurface(canvas, jelly);
  const gl = surface && canvas.getContext("webgl2");
  if (!surface || !gl) return undefined;
  let read: unknown;
  let textures: (WebGLTexture | null | undefined)[] = [];
  let thick = 1;
  const [pullX, pullY, swayX, swayY, dent, grow] = [
    spring(),
    spring(),
    spring(),
    spring(),
    spring(),
    { at: 1, speed: 0 },
  ];
  const from = { x: 0, y: 0 };
  let held = false;
  const share = (color: Rgb) => color.map((part) => part / 255);

  return {
    spill: ({ strength }) => 30 + 30 * strength,
    prepare(scene) {
      const { shape, spill } = scene;
      const key = `${shape.width} ${shape.height} ${spill}`;
      const known = read as { picture: unknown; key: string } | undefined;
      if (known?.picture === shape.picture && known.key === key) return;
      read = { picture: shape.picture, key };
      for (const texture of textures) gl.deleteTexture(texture ?? null);
      const relief = reliefOf(shape, spill);
      thick = relief.thick;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      textures = [reliefTexture(gl, 0, relief), shaderPicture(gl, 1, shape.picture)];
    },
    frame(scene, seconds) {
      if (gl.isContextLost()) return false;
      const { light, shape, ratio, spill } = scene;
      const { look, pointer } = light;
      const { strength } = look;
      if (light.intro >= 0) {
        // It lands small and springs up to its size.
        Object.assign(grow, { at: 0.55, speed: 0 });
        light.intro = -1;
      }
      if (pointer.down && !held) {
        held = true;
        Object.assign(from, { x: pointer.x, y: pointer.y });
      }
      if (!pointer.down && held) {
        held = false;
        // The rest of it is carried along when it is let go.
        swayX.speed -= pullX.at * 7;
        swayY.speed -= pullY.at * 7;
      }
      const [dx, dy] = held ? [pointer.x - from.x, pointer.y - from.y] : [0, 0];
      const far = Math.hypot(dx, dy);
      // The further it is pulled the harder it holds, and it never leaves its canvas.
      const room = (spill - 12) * Math.min(1, 0.4 + strength * 0.6);
      const give = far > 0 ? (room * Math.tanh((far * 0.7) / room)) / far : 0;

      const [stiffness, damping] = readSpringToken(canvas, "--spring-bouncy", [420, 14]);
      const loose = damping * 0.75;
      let calm = true;
      const pull = (one: Sprung, aim: number, stiff: number, slow: number, still: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.004));
        for (let i = 0; i < steps; i++) {
          one.speed += ((aim - one.at) * stiff - one.speed * slow) * (seconds / steps);
          one.at += one.speed * (seconds / steps);
        }
        if (Math.abs(aim - one.at) > still || Math.abs(one.speed) > still * 12) calm = false;
        else Object.assign(one, { at: aim, speed: 0 });
      };
      pull(pullX, dx * give, stiffness, held ? damping * 1.6 : loose, 0.05);
      pull(pullY, dy * give, stiffness, held ? damping * 1.6 : loose, 0.05);
      pull(swayX, 0, stiffness * 0.55, loose * 0.7, 0.05);
      pull(swayY, 0, stiffness * 0.55, loose * 0.7, 0.05);
      pull(dent, (pointer.down ? 1 : 0.55 * light.open) * strength, stiffness, loose, 0.002);
      pull(grow, 1, stiffness * 0.6, loose, 0.0005);

      surface.set({
        uRelief: 0,
        uShape: 1,
        uSize: [scene.width, scene.height],
        uLogo: [shape.width, shape.height],
        uPx: ratio,
        uSpill: spill,
        uThick: thick,
        uStrength: strength,
        uRadius: look.radius,
        uAt: [light.x - pullX.at, light.y - pullY.at],
        uFrom: [from.x, from.y],
        uPull: [pullX.at, pullY.at],
        uSway: [swayX.at, swayY.at],
        uDent: dent.at,
        uGrow: Math.max(0.2, grow.at),
        uDark: scene.palette.dark ? 1 : 0,
        uColor: share(scene.color),
        uColor2: share(scene.color2),
      });
      surface.draw();
      return !calm;
    },
    release: () => surface.release(),
  };
};
