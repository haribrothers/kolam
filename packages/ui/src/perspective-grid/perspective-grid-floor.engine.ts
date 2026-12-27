// A floor that runs to a level horizon. Each pixel below the horizon looks at one place on it, so
// the perspective is exact. Along the horizon lies a thin glow that the floor gives back.
import { gridPainter } from "./perspective-grid.engine";

const floor = `
uniform vec3 uFloor;
void main() {
  vec2 p = at();
  float wide = uResolution.x / uResolution.y, px = 1.0 / uResolution.y;
  // The view turns a little toward the pointer.
  vec2 turn = (uPointer.xy - vec2(0.5 * wide, 0.5)) * min(uPointer.z, 1.5) * uMore.z;
  float line = uFloor.x + turn.y * 0.035, mid = 0.5 * wide - turn.x * 0.1;
  float front = 1.0 - line, down = p.y - line, x = p.x - mid;
  float open = uMore.w;
  // The glow: a bright thread on the horizon, broad in the middle, with a soft light round it.
  float span = x / (0.46 * wide * (0.25 + 0.75 * open));
  float bright = exp(-span * span);
  float thread = exp(-abs(down) / (0.0022 + 0.0035 * bright)) * bright;
  float air = exp(-max(-down, 0.0) / (0.05 * bright + 0.004)) * bright * step(down, 0.0);
  float hot = thread * 0.95 * open, light = 0.0;
  vec3 hue = uColors[1];
  light += (0.8 * thread + 0.34 * air) * open;
  if (down > 0.0) {
    float f = 1.35 * uFocus * uFloor.z;
    // The place on the floor, in heights of the eye above it, and how much of it a pixel covers.
    vec2 g = vec2(x, f) / down;
    vec2 gpx = vec2(length(vec2(1.0, x / down)), f / down) * px / down;
    float cell = wide / front / uFloor.y;
    vec2 at_ = g + vec2(0, -uTime * 0.28 * cell);
    float far = down / front;
    float thick = uLine.x * mix(0.55, 1.5, far);
    vec2 n = net(at_ * vec2(1, -1), vec2(cell), gpx, vec2(thick));
    float fade = mix(1.0, smoothstep(0.0, 0.6, far), uLine.z);
    float rest = n.x * (0.34 + 0.9 * far) * fade;
    // Light lies on the floor under the horizon, in long streaks, and catches the lines there.
    float back = exp(-down / 0.09) * exp(-x * x / (0.05 + 0.5 * down + 0.07 * wide * wide)) * uMore.x;
    float streak = 0.75 + 0.25 * sin(g.x * 7.0 / cell + 1.3 * sin(g.x * 2.3 / cell));
    light += back * (0.6 * streak + 1.4 * n.x) * open;
    hot += exp(-down / 0.02) * bright * 0.2 * uMore.x * open;
    // Every square is faintly lit, deeper toward the back.
    light += uLine.w * 0.075 * smoothstep(0.0, 0.5, far) * (0.5 + 0.5 * smoothstep(0.5, 0.0, length(fract(at_ / cell) - 0.5)));
    // The entrance runs out from the viewer to the horizon.
    float shown = smoothstep(0.0, 0.25, open * 1.3 - 1.0 + far);
    vec2 hand = uPointer.xy - vec2(mid, line);
    float touch = 0.0;
    if (hand.y > 0.0) {
      vec2 d = (g - vec2(hand.x, f) / hand.y) / (uReach * 1.7 / max(hand.y, 0.12));
      touch = exp(-dot(d, d)) * uPointer.z;
    }
    for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
      vec2 w = uWaves[i].xy - vec2(mid, line);
      w.y = max(w.y, 0.15);
      touch += 1.5 * ring(distance(g, vec2(w.x, f) / w.y) * 0.42, uWaves[i].z);
    }
    // Even steps of it look even from here, however far away they are.
    float z = log(g.y / (f / front)) / 2.8;
    vec2 s = scanned(z);
    touch = min(touch, 1.6);
    hot += n.x * (0.55 * touch + 0.55 * s.x + 0.35 * s.y) * shown;
    light = light * mix(shown, 1.0, 0.4) + (rest + n.x * (1.1 * touch + 1.2 * s.y) + 0.13 * touch + 0.28 * s.x + 0.12 * s.y) * shown;
    if (uMore.y > 0.0) {
      // Points of light at the crossings, each shining in its own time.
      vec2 id = floor(at_ / cell + 0.5);
      float own = rnd(ivec3(id, 9 + int(uSeed)));
      float shine = pow(0.5 + 0.5 * sin(uTime * (0.6 + own) + own * 40.0), 4.0) * step(0.5, own);
      hot += n.y * shine * shown * (0.75 + 0.9 * far);
    }
    hue = mix(uColors[0], uColors[1], clamp(back * 1.6 + 0.4 * s.y, 0.0, 1.0));
    hue = mix(hue, uColors[2], clamp(touch * 0.9 + 0.8 * s.x, 0.0, 1.0));
  }
  lit(hue, light, hot);
}`;

export const createFloor = gridPainter(
  floor,
  () => [-0.05, 1],
  (look) => ({ uFloor: [look.horizon / 100, look.cells / look.scale, look.depth] }),
  21.2,
);
