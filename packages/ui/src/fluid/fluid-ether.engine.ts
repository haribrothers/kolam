import { createFluid, display } from "./fluid.engine";

// Glowing liquid: the faster it runs the further its colour goes along the three, to a white core.
const fragmentShader = `${display}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 dye = texture(uA, uv).rgb;
  float amount = dye.r + dye.g + dye.b;
  float fast = flowAt(uv);
  float soft = softAt(uv, 5.0);
  float heat = 1.0 - exp(-(amount * 0.75 + soft * 0.35 + fast * 0.55));
  heat = smoothstep(0.05, 1.0, heat);
  vec3 share = dye / max(amount, 1e-4);
  vec3 hue = ramp(heat * 1.15 - 0.1);
  if (uUse == 1) {
    share = pow(share, vec3(2.0));
    hue = (share.r * uColors[0] + share.g * uColors[1] + share.b * uColors[2]) / max(share.r + share.g + share.b, 1e-4);
  }
  if (uUse == 2) hue = blend(heat * 0.6 + uTime * 0.05);
  if (uUse == 3) hue = wheel(heat * 0.8 + 0.25 * dot(share, vec3(0.0, 0.5, 1.0)) + uTime * 0.03);
  // Colour laid by hand shows as itself, a bright ribbon among the colours of the flow.
  float laid = uUse == 1 ? 0.0 : smoothstep(0.04, 0.4, texture(uA, uv).a);
  vec3 own = pow(share, vec3(3.0));
  hue = mix(hue, (own.r * uColors[0] + own.g * uColors[1] + own.b * uColors[2]) / max(own.r + own.g + own.b, 1e-4), laid);
  heat = mix(heat, 0.62, laid * 0.85);
  // Light slides over the swells of the liquid.
  vec2 t = uTexel * 3.0;
  vec2 slope = vec2(amountAt(uv + vec2(t.x, 0)) - amountAt(uv - vec2(t.x, 0)), amountAt(uv + vec2(0, t.y)) - amountAt(uv - vec2(0, t.y)));
  vec3 n = normalize(vec3(-slope * 4.5 * uLook.y, 1.0));
  float lit = dot(n, normalize(vec3(-0.45, 0.6, 0.66))) / 0.66;
  float gleam = pow(max(dot(n, normalize(vec3(-0.25, 0.33, 0.9))), 0.0), 60.0) * smoothstep(0.2, 0.8, heat);
  float g = hash(floor(gl_FragCoord.xy / max(1.0, uPx)) + 0.37) - 0.5;
  float core = smoothstep(0.62, 1.0, heat);
  if (uDark > 0.5) {
    vec3 light = hue * heat * (0.85 + 0.75 * uLook.x) * mix(1.0, lit, 0.6);
    light += hue * soft * 0.2 * uLook.x;
    light = mix(light, vec3(1.0, 0.98, 0.95), core * (0.45 + 0.6 * uLook.x) * (uUse == 1 ? 0.25 : 1.0));
    light += gleam * uLook.y * 0.12;
    light *= 1.0 + g * uLook.z * 0.6;
    float a = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0);
    finish(light / max(a, 1e-4), a);
  } else {
    vec3 c = hue * mix(1.0, max(lit, 0.5), 0.8) + gleam * uLook.y * 0.35;
    c = mix(c, vec3(1.0, 0.97, 0.9), core * 0.55 * (0.4 + uLook.x));
    c *= 1.0 + g * uLook.z * 0.5;
    finish(c, smoothstep(0.0, 0.62, heat + soft * 0.12 * uLook.x));
  }
}`;

/** Draws the ether look, or nothing without WebGL2 and half-float fields. */
export const createEther = (canvas: HTMLCanvasElement) => createFluid(canvas, fragmentShader);
