// The traffic of a night road as long trails of light, winding away to a horizon and mirrored in the
// wet ground. The road itself is all but unseen.
import { type CorridorStyle, corridorPainter, hue, pressed } from "./light-corridor.engine";

// uRoad: shape, bend, half width, middle. uTrail_: lanes, length, size, rush. uLook: how the view
// turns across and down, how wide it is, the mirror. uPart: 0 trails, 1 posts, 2 dust; 1 in the mirror.
const kit = `uniform vec4 uRoad, uTrail_, uLook;
uniform vec2 uPart;
uniform vec3 uOther, uPole;
const float FAR = 0.335;
const float HIGH = 0.665;
// How far the road's middle is from the middle of the box: q is 1 at the foot of the box and 0 at
// the horizon.
float swing(float q) {
  float a;
  float far = pow(max(q, 0.0), 0.42);
  // Past the foot of the box it runs on almost straight.
  if (far > 0.9) far = 0.9 + 0.2 * tanh((far - 0.9) * 5.0);
  float t = uTime * 0.05;
  if (uRoad.x < 0.5) a = 0.62 * sin(far * 7.4 + 0.1 + 0.25 * sin(t)) * (1.15 - 0.75 * far) * far;
  else if (uRoad.x < 1.5) a = 0.0;
  else if (uRoad.x < 2.5) a = 0.55 * sin(far * 3.6 + 2.4 + 0.2 * sin(t)) * (1.0 - far);
  else if (uRoad.x < 3.5) a = 0.3 * sin(far * 5.0 + 0.8 + 0.2 * sin(t)) * (1.0 - 0.6 * far);
  else a = 0.75 * sin(far * 11.5 + 0.2 * sin(t)) * (1.1 - 0.8 * far) * far;
  return a * uRoad.y * 0.62 * wide();
}
float rise(float q) { return uRoad.x > 2.5 && uRoad.x < 3.5 ? 0.045 * sin(pow(q, 0.45) * 9.0 + uTime * 0.07) * smoothstep(0.0, 0.3, q) * (1.0 - q * 0.6) : 0.0; }
`;

const vertex = `${kit}
// What lies x across the road and e above the ground, as far as q says.
vec2 seen(float x, float e, float q) {
  if (uPart.y > 0.5) e = -e;
  return vec2(0.5 * wide() + uLook.x * (1.0 - q) + (swing(q) + x * q * uScale) / uLook.z,
    FAR + uLook.y + (HIGH - e) * q / mix(1.0, uLook.z, 0.4) + rise(q));
}
void main() {
  float s = float(corner() / 2) / uSteps;
  float q = 2.4 * pow(0.0032, s);
  float way = strip() % 2 == 0 ? -1.0 : 1.0;
  float half_ = uRoad.z;
  float light, hot, w, soft_, x, e, end = 0.0;
  vec3 c;
  if (uPart.x < 0.5) {
    float lane = floor(own(1) * uTrail_.x);
    float room = half_ * (1.0 - uRoad.w);
    // They run close together in each lane, at the height of lamps.
    x = way * (half_ * uRoad.w + room * (lane + 0.5 + 0.5 * (own(2) + own(3) - 1.0)) / uTrail_.x);
    x += 0.02 * sin(s * 9.0 + own(4) * TAU);
    e = 0.05 + 0.17 * own(5) + 0.05 * own(6);
    float reach = uTrail_.y * (1.0 + 2.5 * uTrail_.w);
    // Long stretches of light, one behind another, that move toward the viewer on one side and away
    // on the other.
    float run = s * 2.2 / reach + way * uTime * 0.22 * (0.7 + 0.6 * own(7)) / reach + own(8) * 50.0;
    float on = smoothstep(0.34 - 0.2 * uTrail_.w, 0.62, soft(vec2(run, float(strip())), 5));
    light = on * (0.3 + 0.75 * own(9) * own(9)) * (0.4 + 0.6 * smoothstep(0.0, 0.35, q));
    hot = on * own(10) * own(10) * 0.95 * smoothstep(0.0, 0.2, q);
    w = uTrail_.z * uPx * (0.25 + 2.3 * pow(q, 0.85) * (0.3 + own(9)));
    soft_ = 2.2 * w;
    float tone = own(11);
    c = way < 0.0 ? ramp(tone * tone) : mix(uOther, mix(uOther, vec3(1), 0.55), tone * tone * uDark);
  } else if (uPart.x < 1.5) {
    // Posts stand on both shoulders and come closer.
    float lap = fract(floor(float(strip()) * 0.5) / uTrail_.w + (way > 0.0 ? 0.07 : 0.0) + uTime * 0.06);
    q = 1.3 * pow(0.012, 1.0 - lap);
    float up = min(float(corner() / 2) / 4.0, 1.0);
    x = way * (half_ + 0.2);
    e = 0.3 * uTrail_.z * up;
    light = 0.85 * smoothstep(0.0, 0.25, lap) * (0.35 + 0.65 * up);
    hot = 0.5 * up;
    w = uPx * (0.4 + 3.6 * q);
    soft_ = 2.0 * w;
    c = uPole;
  } else {
    q = 1.2 * pow(0.06, fract(own(1) + uTime * 0.02));
    x = (own(2) * 2.0 - 1.0) * half_ * 1.5;
    e = 0.7 * own(3) * own(3);
    end = float(corner() / 2) * 2.0 - 1.0;
    light = 0.95 * (0.5 + 0.5 * sin(uTime * 0.9 + own(4) * TAU)) * smoothstep(1.2, 0.9, q);
    hot = 0.4;
    w = uPx * (0.6 + 1.5 * q);
    soft_ = 2.2 * w;
    c = way < 0.0 ? uColors[0] : uOther;
  }
  vec2 p = seen(x, e, q);
  vec2 next = uPart.x < 0.5 ? seen(x, e, q * 0.985) : p - vec2(0, 0.01);
  if (uPart.y > 0.5) {
    // Wet ground spreads the light and breaks it up.
    float break_ = soft(vec2(p.y * 46.0, p.x * 5.0 + uTime * 0.12), 8);
    light *= uLook.w * 0.62 * smoothstep(0.2, 0.75, break_) * smoothstep(0.0, 0.12, q);
    float off = (break_ - 0.5) * 0.02 * q;
    p.x += off;
    next.x += off;
    hot *= 0.2;
    soft_ *= 1.9;
    w *= 1.2;
  }
  vec2 d = p - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach * 1.4)) * min(uPointer.z, 1.5);
  light *= 1.0 + 0.9 * near;
  hot += 0.3 * near;
  // A click sends light down the road, from the viewer to the horizon.
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    float wave = bell((log(q) + uWaves[k].z * 3.4 - 0.4) / 0.6) * kept(k) * exp(-uWaves[k].z * 0.6);
    light *= 1.0 + 0.95 * wave;
    hot += 0.5 * wave;
    w *= 1.0 + 0.5 * wave;
  }
  // It opens from the horizon toward the viewer.
  light *= smoothstep(0.0, 0.3, uOpen * 1.35 - (1.0 - s) * (uPart.x < 0.5 ? 1.0 : 0.8));
  vInk = vec4(c, light);
  vHot = vec3(hot, uPart.y > 0.5 ? 0.5 : 0.22, 0);
  lay(p, next, w, soft_, end);
}`;

const under = `${kit}uniform vec4 uGroundInk;
void main() {
  vec2 p = at();
  float q = (p.y - FAR - uLook.y) / HIGH * mix(1.0, uLook.z, 0.4);
  if (q <= 0.0) { o = vec4(0); return; }
  float x = ((p.x - 0.5 * wide() - uLook.x * (1.0 - q)) * uLook.z - swing(q)) / (q * uScale) / uRoad.z;
  float road = exp(-pow(abs(x) * 0.8, 4.0));
  // Wet tar shines in long, broken streaks that lie across the view.
  float wet = soft(vec2(p.x * 3.0, p.y * 120.0), 2) * 0.6 + 0.4;
  float light = uGroundInk.a * uOpen * road * wet * 0.2 * smoothstep(0.0, 0.1, q);
  vec3 c = mix(uGroundInk.rgb, x < 0.0 ? uColors[0] : uOther, 0.4 * exp(-pow((abs(x) - 0.5) * 2.2, 2.0)));
  lit(c, light, 0.0);
}`;

const road = (): CorridorStyle => {
  const rush = pressed();
  let held = 0;
  return {
    opens: 1.1,
    vertex,
    under,
    hasUnder: (look) => look.roadOpacity > 0,
    extra: (look) => [look.oncomingColor, look.roadColor, look.poleColor],
    holds: (look) => look.rush > 0,
    uniforms(frame) {
      const { now, scene } = frame;
      const { settings: look, width, height } = scene;
      held = rush(frame, 1.8 * look.rush) * look.rush;
      const pull = 0.36 * now.near * look.pointerPull * look.steer;
      return {
        uCount: 2,
        uRoad: [
          ["winding", "straight", "gentle", "hills", "sharp"].indexOf(look.curve),
          look.bend * (1 - 0.35 * Math.min(1, held)),
          0.78 * look.roadWidth,
          0.4 * look.middleWidth,
        ],
        uTrail_: [look.lanes, look.trailLength, look.lightSize, held],
        uLook: [
          (now.x - width / height / 2) * pull,
          (now.y - 0.5) * pull * 0.25,
          look.view * (1 + 0.45 * held),
          look.reflections,
        ],
        uOther: hue(frame, 3),
        uGroundInk: [...hue(frame, 2), look.roadOpacity],
        uPole: hue(frame, 1),
        uPart: [0, 0],
      };
    },
    strips({ scene: { settings: look, coarse } }, draw) {
      const trails = Math.round(look.trailCount * (coarse ? 0.7 : 1));
      const posts = { uTrail_: [look.lanes, look.trailLength, look.poleHeight, look.poles] };
      for (const mirror of look.reflections > 0 ? [1, 0] : [0]) {
        draw(88, trails, { uPart: [0, mirror] });
        if (look.poles > 0) draw(4, look.poles * 2, { ...posts, uPart: [1, mirror] });
      }
      draw(1, Math.round(look.dust * 220), { uPart: [2, 0] });
    },
  };
};

/** Draws the road style, or nothing without WebGL2. */
export const createRoad = (canvas: HTMLCanvasElement) => corridorPainter(road())(canvas);
