import { createFluid, display } from "./fluid.engine";

// Coloured powder on still water, which has light of its own over the whole box, bent by the flow
// and by slow ripples. Each grain keeps one colour, so two powders mix as powders do rather than as
// paint, and the powder floats, so it leaves a soft shadow a little below and to the right.
const fragmentShader = `${display}
vec4 over(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  return vec4((top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4), a);
}
float ridges(vec2 p) {
  float a = 1.0 - abs(2.0 * noise(p + 0.6 * noise(p * 1.7 - uTime * 0.12)) - 1.0);
  return a * a;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 px = gl_FragCoord.xy / uPx;
  vec2 p = place();
  bool dark = uDark > 0.5;
  float glow = uLook.x;
  float shading = uLook.y;
  float coarse = uLook.z;
  vec2 t = uTexel * 2.0;
  vec2 dip = vec2(flowAt(uv - vec2(t.x, 0)) - flowAt(uv + vec2(t.x, 0)), flowAt(uv - vec2(0, t.y)) - flowAt(uv + vec2(0, t.y)));
  vec2 bent = p + dip * 0.5;
  float web = ridges(bent * 5.0 + uTime * 0.11) * ridges(bent * 6.1 - uTime * 0.09 + 9.0);
  float wave = clouds(bent * vec2(1.6, 4.0) + vec2(uTime * 0.05, uTime * 0.09));
  vec3 n = normalize(vec3(16.0 * dip + (wave - 0.5) * vec2(0.2, 0.7), 1));
  float glint = pow(max(dot(n, vec3(-0.268, 0.358, 0.894)), 0.0), 70.0);
  float sky = smoothstep(0.25, 0.8, wave + 0.35 * (1.0 - uv.y) - 0.1);
  vec3 deep = uColors[2];
  vec4 water = dark
    ? vec4(mix(deep * 0.55, mix(deep, vec3(1), 0.35), clamp(sky * 0.45 + web * 1.1 + glint * 0.5, 0.0, 1.0)),
      0.2 + shading * (0.24 * sky + 0.75 * web + 0.3 * glint))
    : vec4(mix(deep, vec3(1), clamp(web * 1.5 + glint * 0.6, 0.0, 0.9)),
      0.16 + shading * (0.3 * sky + 0.2 * web) + (1.0 - n.z) * 1.4);
  vec3 dye = texture(uA, uv).rgb;
  float amount = dye.r + dye.g + dye.b;
  vec3 share = dye / max(amount, 1e-4);
  float cover = 1.0 - exp(-amount * 3.0);
  vec2 cell = floor(px / 1.3);
  float g = hash(cell);
  float speck = smoothstep(g * 0.7, g * 0.7 + 0.25, cover) * smoothstep(0.0, 0.08, cover);
  float a = mix(cover, max(speck, cover * (0.75 + 0.25 * g)), coarse);
  vec3 sharp = share * share * share;
  sharp /= max(sharp.r + sharp.g + sharp.b, 1e-4);
  float pick = hash(cell + 5.71);
  vec3 c = mix(sharp.r * uColors[0] + sharp.g * uColors[1] + sharp.b * uColors[2],
    uColors[pick < share.r ? 0 : pick < share.r + share.g ? 1 : 2], 0.5 * coarse);
  if (uUse == 0) c = ramp(flowAt(uv) * 3.0);
  if (uUse == 2) c = blend(dot(share, vec3(0, 0.3333, 0.6667)) + uTime * 0.03);
  if (uUse == 3) c = wheel(dot(share, vec3(0, 0.3333, 0.6667)) + uv.x * 0.5 + uTime * 0.03);
  c *= 1.0 + (hash(cell + 17.31) - 0.5) * 0.4 * coarse;
  vec2 x = vec2(uTexel.x * 1.5, 0);
  vec2 y = vec2(0, uTexel.y * 1.5);
  vec2 slope = vec2(amountAt(uv + x) - amountAt(uv - x), amountAt(uv + y) - amountAt(uv - y)) / 3.0;
  vec3 m = normalize(vec3(-slope * (3.0 + 9.0 * shading), 1));
  c *= mix(1.0, 0.72 + 0.42 * dot(m, vec3(-0.451, 0.551, 0.702)), shading);
  float shade = softAt(uv + vec2(-6.0, 8.0) * uPx / uResolution, 3.0);
  water.rgb *= 1.0 - (dark ? 0.55 : 0.3) * shading * (1.0 - exp(-shade * 2.0));
  if (dark) {
    c = mix(c, vec3(1), glow * 0.22);
    float halo = (1.0 - exp(-softAt(uv, 6.0) * 2.0)) * glow * 0.45;
    water = over(vec4(c, halo), water);
  }
  vec4 all = over(vec4(c, a), water);
  finish(all.rgb, all.a);
}`;

/** Draws the rangoli look, or nothing without WebGL2 and half-float fields. */
export const createRangoli = (canvas: HTMLCanvasElement) => createFluid(canvas, fragmentShader);
