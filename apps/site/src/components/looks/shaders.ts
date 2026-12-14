/**
 * The looks showcase's animated backgrounds as WebGL fragment shaders. Each draws a full-screen
 * quad from the time, the pointer (0 to 1 across the canvas, y up) and the mode, so they need no
 * textures. They are written for low resolution: the canvas is drawn at half size and stretched.
 */

export const shaderKinds = ["molten", "waves", "blinds"] as const;
export type ShaderKind = (typeof shaderKinds)[number];

export const vertexShader = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const common = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p *= 2.03;
    amplitude *= 0.5;
  }
  return value;
}
`;

/** Liquid metal: warped noise cooled to near black, glowing orange and pale gold where it is hot. */
const molten = `${common}
void main() {
  vec2 aspect = vec2(u_res.x / u_res.y, 1.0);
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv * aspect * 2.2;
  vec2 m = u_pointer * aspect * 2.2;
  float t = u_time * 0.07;
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + t * 0.7), fbm(p + 3.0 * q + vec2(8.3, 2.8) - t * 0.6));
  float f = fbm(p + 3.0 * r);
  float d = length(p - m);
  f += 0.32 * exp(-d * d * 1.6);
  float ripples = pow(0.5 + 0.5 * sin(f * 22.0 - t * 6.0), 10.0);
  vec3 colour = mix(vec3(0.035, 0.018, 0.012), vec3(0.86, 0.33, 0.08), smoothstep(0.38, 0.78, f));
  colour = mix(colour, vec3(1.0, 0.87, 0.62), smoothstep(0.72, 0.98, f) * 0.9);
  colour += vec3(1.0, 0.72, 0.42) * ripples * smoothstep(0.42, 0.82, f) * 0.4;
  gl_FragColor = vec4(colour, 1.0);
}
`;

/** Satin: soft folds of cloth over a pale (or deep) gradient, with a sheen along each fold. */
const waves = `${common}
void main() {
  vec2 aspect = vec2(u_res.x / u_res.y, 1.0);
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv * aspect;
  vec2 m = u_pointer * aspect;
  float t = u_time * 0.25;
  float pull = 0.12 * exp(-pow(length(p - m) * 2.2, 2.0));
  float w = p.y * 3.0
    + 0.55 * sin(p.x * 2.3 + t)
    + 0.35 * sin(p.x * 4.1 - t * 1.3 + p.y * 1.7)
    + 0.2 * fbm(p * 2.0 + t * 0.2)
    + pull * 6.0;
  float fold = 0.5 + 0.5 * sin(w * 3.2);
  float sheen = pow(fold, 14.0);
  vec3 top = mix(vec3(0.97, 0.94, 0.91), vec3(0.055, 0.05, 0.08), u_dark);
  vec3 middle = mix(vec3(0.94, 0.84, 0.8), vec3(0.12, 0.08, 0.15), u_dark);
  vec3 bottom = mix(vec3(0.85, 0.78, 0.91), vec3(0.17, 0.09, 0.19), u_dark);
  vec3 base = mix(bottom, middle, smoothstep(0.0, 0.55, uv.y));
  base = mix(base, top, smoothstep(0.5, 1.0, uv.y));
  vec3 warm = mix(vec3(0.88, 0.31, 0.16), vec3(0.95, 0.42, 0.28), u_dark);
  vec3 cool = mix(vec3(0.18, 0.44, 0.69), vec3(0.36, 0.55, 0.86), u_dark);
  vec3 tint = mix(warm, cool, 0.5 + 0.5 * sin(p.x * 1.4 + t * 0.6));
  vec3 colour = mix(base, tint, (1.0 - fold) * 0.28);
  colour += sheen * mix(vec3(0.42), vec3(0.22), u_dark);
  gl_FragColor = vec4(colour, 1.0);
}
`;

/** Blinds: vertical slats over a sunset gradient, each turning a little, lit near the pointer. */
const blinds = `${common}
void main() {
  vec2 aspect = vec2(u_res.x / u_res.y, 1.0);
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time * 0.5;
  float count = floor(u_res.x / 22.0) + 6.0;
  float x = uv.x * count;
  float slat = floor(x);
  float across = fract(x);
  float turn = 0.5 + 0.35 * sin(t + slat * 0.38) + 0.25 * (u_pointer.x - uv.x);
  vec3 a = vec3(1.0, 0.48, 0.27);
  vec3 b = vec3(0.84, 0.25, 0.62);
  vec3 c = vec3(0.36, 0.29, 0.86);
  float g = clamp(uv.x * 0.85 + (1.0 - uv.y) * 0.25, 0.0, 1.0);
  vec3 base = g < 0.5 ? mix(a, b, g * 2.0) : mix(b, c, g * 2.0 - 1.0);
  base *= mix(1.0, 0.45, u_dark);
  float shade = mix(1.18, 0.7, pow(across, mix(0.6, 1.6, turn)));
  float edge = smoothstep(0.0, 0.06, across) * smoothstep(1.0, 0.94, across);
  vec3 colour = base * shade * mix(0.62, 1.0, edge);
  float d = length((uv - u_pointer) * aspect);
  colour += vec3(1.0, 0.92, 0.86) * 0.28 * exp(-d * d * 5.0);
  gl_FragColor = vec4(colour, 1.0);
}
`;

export const fragmentShaders: Record<ShaderKind, string> = { molten, waves, blinds };
