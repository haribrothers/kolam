// Molten metal in the shape of the logo, on the graphics card. Bands of light and dark run through
// it slowly, bend round the shape's own edges as they would on a rounded rim, and lean with the
// pointer, which leaves a swell in them.
import { type Rgb, shaderPicture, shaderSurface } from "../../lib/background/background";
import { type CreateShapeDrawing, reliefOf, reliefTexture } from "./logo-light-shape.engine";

const metal = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uRelief, uShape;
uniform vec2 uSize, uLogo, uAt, uLean;
uniform float uPx, uSpill, uThick, uTime, uStrength, uRadius, uOpen, uPour, uDark;
uniform vec3 uColor, uColor2;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** One turn of what the metal mirrors: deep shade, a grey floor, a hard horizon and a bright sky. */
float mirrored(float t) {
  t = fract(t);
  float v = mix(0.1, 0.42, smoothstep(0.0, 0.2, t));
  v = mix(v, 0.2, smoothstep(0.24, 0.38, t));
  v = mix(v, 0.98, smoothstep(0.44, 0.52, t));
  v = mix(v, 0.72, smoothstep(0.56, 0.72, t));
  v = mix(v, 0.94, smoothstep(0.74, 0.8, t));
  return mix(v, 0.1, smoothstep(0.86, 1.0, t));
}
void main() {
  // From the logo's top left corner, in px, with down as down.
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx - uSpill;
  float cover = texture(uShape, p / uLogo).a;
  if (any(lessThan(p, vec2(0))) || any(greaterThan(p, uLogo)) || cover < 0.004) { o = vec4(0); return; }
  vec2 uv = (p + uSpill) / uSize;
  vec2 e = 1.5 / uSize;
  float deep = texture(uRelief, uv).r;
  float high = texture(uRelief, uv).g;
  vec2 slope = vec2(texture(uRelief, uv + vec2(e.x, 0)).g - texture(uRelief, uv - vec2(e.x, 0)).g,
    texture(uRelief, uv + vec2(0, e.y)).g - texture(uRelief, uv - vec2(0, e.y)).g) / 3.0 * uThick;
  float scale = max(uLogo.y, uLogo.x * 0.35);
  vec2 q = p / scale;
  vec2 drift = vec2(noise(q * 2.3 + vec2(0, uTime * 0.16)), noise(q * 2.3 + vec2(7.3, -uTime * 0.13))) - 0.5;
  // The way the bands run turns a little with the pointer.
  float turn = 0.9 + uLean.x * 0.5;
  vec2 way = vec2(cos(turn), sin(turn));
  vec2 to = p - uAt;
  float swell = uOpen * exp(-dot(to, to) / (uRadius * uRadius * 0.3));
  float t = dot(q, way) * 1.25 + dot(drift, vec2(0.75, 0.6)) + uTime * 0.11 + uLean.y * 0.22;
  t += dot(slope, vec2(-0.5, -0.8)) * 0.55 * uStrength;
  t += swell * 0.4 * uStrength;
  // Light of each colour bends by its own amount, most where the rim is steep.
  float steep = 1.0 - high;
  float split = (0.012 + 0.045 * steep + 0.03 * swell) * uStrength;
  vec3 c = vec3(mirrored(t + split), mirrored(t), mirrored(t - split));
  float grey = dot(c, vec3(0.3, 0.5, 0.2));
  vec3 tint = mix(uColor, uColor2, smoothstep(0.2, 0.8, noise(q * 1.6 - uTime * 0.08) + 0.15 * uLean.x));
  // The tint sits in the middle greys, as a coloured room does in chrome.
  c = mix(c, tint * (0.35 + grey * 0.95), (0.26 + 0.34 * steep) * smoothstep(1.0, 0.55, grey));
  // A rim to hold the shape on a page as pale or as dark as the metal is there.
  float rim = 1.0 - smoothstep(0.0, 1.6, deep);
  c = mix(c, mix(vec3(0.16), vec3(0.85), uDark), rim * 0.55);
  c += swell * 0.12 * uStrength;
  // It pours in from the top, with a lip that swings and a bright line along it.
  float lip = uPour - (p.y + 5.0 * sin(p.x / scale * 7.0 + uTime * 5.0) + 3.0 * sin(p.x / scale * 13.0 - uTime * 7.0));
  float in_ = smoothstep(-0.7, 0.7, lip);
  c += 0.5 * exp(-lip * lip / 18.0) * step(uPour, uLogo.y + 20.0);
  float alpha = cover * in_;
  o = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}`;

const pourSeconds = 1.5;

export const createLiquid: CreateShapeDrawing = (canvas) => {
  const surface = shaderSurface(canvas, metal);
  const gl = surface && canvas.getContext("webgl2");
  if (!surface || !gl) return undefined;
  let read: unknown;
  let textures: (WebGLTexture | null | undefined)[] = [];
  let thick = 1;
  let time = 4;
  const lean = { x: 0, y: 0 };
  const share = (color: Rgb) => color.map((part) => part / 255);
  const spill = 4;

  return {
    spill: () => spill,
    prepare({ shape }) {
      if (read === shape.picture) return;
      read = shape.picture;
      for (const texture of textures) gl.deleteTexture(texture ?? null);
      const relief = reliefOf(shape, spill);
      thick = relief.thick;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      textures = [reliefTexture(gl, 0, relief), shaderPicture(gl, 1, shape.picture)];
    },
    frame(scene, seconds) {
      if (gl.isContextLost()) return false;
      const { light, shape, palette, ratio } = scene;
      const { look, pointer } = light;
      time += seconds * look.speed;
      const follow = 1 - Math.exp(-seconds * 3.5);
      const aim = pointer.inside
        ? { x: light.x / shape.width - 0.5, y: light.y / shape.height - 0.5 }
        : { x: 0, y: 0 };
      lean.x += (aim.x * 2 * look.strength - lean.x) * follow;
      lean.y += (aim.y * 2 * look.strength - lean.y) * follow;
      const poured = light.intro >= 0 ? light.intro / pourSeconds : 1;
      if (poured >= 1) light.intro = -1;
      surface.set({
        uRelief: 0,
        uShape: 1,
        uSize: [scene.width, scene.height],
        uLogo: [shape.width, shape.height],
        uPx: ratio,
        uSpill: scene.spill,
        uThick: thick,
        uTime: time,
        uStrength: look.strength,
        uRadius: look.radius,
        uAt: [light.x, light.y],
        uOpen: light.open,
        uLean: [lean.x, lean.y],
        uPour: poured >= 1 ? 1e5 : -10 + (1 - (1 - poured) ** 1.6) * (shape.height + 24),
        uDark: palette.dark ? 1 : 0,
        uColor: share(scene.color),
        uColor2: share(scene.color2),
      });
      surface.draw();
      return light.intro >= 0 || look.speed > 0;
    },
    release: () => surface.release(),
  };
};
