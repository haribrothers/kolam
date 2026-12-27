// Over a thousand glass splinters in ribbons at four depths. Each is one small strip that the
// graphics card lays along its ribbon; its shape, its edges and its blur are worked out inside it,
// so the near ones are crisp and the far ones are soft at no extra cost.
import { clamp } from "../../lib/background/background";
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uForm: splinter size, spread, twist, billow. uMore: chrome, placement, depth blur, count.
// uView: how far the view leans across and down, the swirl. uMarks: 0 splinters, 1 plus, 2 dots.
const vertex = `
uniform vec4 uForm, uMore;
uniform vec3 uView;
uniform float uMarks;
out vec4 vInk;
out vec4 vBit;
out vec4 vBody;
float own(int n) { return rnd(ivec3(gl_InstanceID, n, int(uSeed))); }
// Where the splinter at s (-1 to 1 along) and v (across) of ribbon k is, and how deep.
vec3 ribbon(float s, vec2 v, int k) {
  float t = uTime * 0.16;
  float W = wide();
  vec3 c; vec2 n; float open;
  if (k == 0) {
    c = vec3(s * 0.64 * W, -0.36 * s + 0.07 * uForm.w * sin(s * 3.0 + t * 1.6), 0.0);
    n = normalize(vec2(0.36, 0.64 * W));
    open = 0.05 + 0.36 * pow(abs(s), 1.35);
  } else if (k == 1) {
    c = vec3(W * (-0.1 + 0.3 * s + 0.22 * s * s), 0.62 * s + 0.05 * uForm.w * sin(s * 2.6 - t * 1.4), 0.5);
    n = normalize(vec2(0.7, -0.3 * W));
    open = 0.06 + 0.17 * (0.5 + 0.5 * sin(s * 3.2 + 1.0 + t));
  } else if (k == 2) {
    c = vec3(s * 0.75 * W, 0.3 * sin(s * 2.4 + 0.6 + t * 0.6) * (0.6 + 0.4 * uForm.w) - 0.08, 1.3);
    n = vec2(0.2, 1);
    open = 0.05 + 0.08 * (0.5 + 0.5 * cos(s * 4.0 - t));
  } else {
    c = vec3(s * 0.9 * W, -0.34 * s * s + 0.42 + 0.1 * sin(s * 2.0 + t) * uForm.w, 2.2);
    n = vec2(0, 1);
    open = 0.1;
  }
  open *= uForm.y * (1.0 + 0.25 * uForm.w * sin(t * 1.3 + s * 2.0 + float(k)));
  float a = s * uForm.z * 5.0 + t * 1.2 + float(k) * 1.3;
  vec2 w = spin(a) * v;
  c.xy += n * w.x * open;
  c.z += w.y * open * 2.2;
  if (uMore.y == 1.0) c.x = c.x * 0.5 - 0.25 * W;
  if (uMore.y == 2.0) c.x = c.x * 0.5 + 0.25 * W;
  if (uMore.y == 3.0) c.x *= 0.5;
  return c * vec3(uScale, uScale, 1);
}
vec2 seen(vec3 p) {
  float far = 1.0 / (1.0 + 0.42 * p.z);
  return p.xy * far + uView.xy * (0.02 + 0.05 * p.z);
}
void main() {
  vec2 corner = vec2(gl_VertexID / 2, gl_VertexID % 2) * 2.0 - 1.0;
  vec2 hand = uPointer.xy - vec2(0.5 * wide(), 0.5) - uMove;
  vec2 P; vec2 along; float len; float thick; float blur; float lit = 0.0; float roll; float a = 1.0;
  if (uMarks > 0.5) {
    float z = own(3) * 2.4;
    P = (vec2(own(1), own(2)) - 0.5) * vec2(wide(), 1) * 1.02 + uView.xy * (0.02 + 0.05 * z);
    float size = 0.015 / (1.0 + 0.3 * z);
    // The mark nearest the pointer gets a frame. Each looks at all the others to find out.
    float best = 9.0; int which = -1;
    for (int i = 0; i < 34; i++) {
      float zi = rnd(ivec3(i, 3, int(uSeed))) * 2.4;
      vec2 Q = (vec2(rnd(ivec3(i, 1, int(uSeed))), rnd(ivec3(i, 2, int(uSeed)))) - 0.5) * vec2(wide(), 1) * 1.02 + uView.xy * (0.02 + 0.05 * zi);
      float e = distance(Q, hand);
      if (e < best) { best = e; which = i; }
    }
    float framed = which == gl_InstanceID ? uPointer.z : 0.0;
    float blink = own(4) < 0.3 ? 0.45 + 0.55 * sin(uTime * 1.1 + own(5) * 9.0) : 1.0;
    float grow = framed > 0.01 ? 2.6 : 1.0;
    vInk = vec4(mix(uColors[0], vec3(1), 0.6 * uDark), (0.95 - 0.2 * z) * blink * uOpen + framed * 0.5);
    vBit = vec4(corner * grow, uMarks, framed);
    vBody = vec4(size * uResolution.y, 0, 0, 0);
    along = vec2(1, 0); len = size * grow; thick = size * grow;
  } else {
    float pick = own(0);
    int k = pick < 0.42 ? 0 : pick < 0.66 ? 1 : pick < 0.86 ? 2 : 3;
    float flow = uTime * (0.016 + 0.01 * own(6)) / (1.0 + 0.3 * float(k));
    float s = fract(own(1) + flow) * 2.0 - 1.0;
    // Most lie near the middle of the ribbon, a few stray.
    vec2 v = vec2(own(2) + own(3) + own(4) - 1.5, own(5) + own(7) - 1.0) * vec2(1.1, 1.0);
    vec3 p = ribbon(s, v, k);
    vec3 q = ribbon(s + 0.02, v, k);
    P = seen(p);
    along = seen(q) - P;
    along = spin((own(8) - 0.5) * 1.1) * normalize(along + 1e-5);
    float far = 1.0 / (1.0 + 0.42 * max(p.z, -0.9));
    roll = own(9) * TAU + uTime * (0.25 + 0.5 * own(10));
    // They part round the pointer and catch the light there.
    vec2 d = P - hand;
    float gone = length(d);
    float near = exp(-gone * gone / (uReach * uReach)) * uPointer.z;
    P += d / max(gone, 0.01) * near * uReach * 0.55 * far;
    lit += 0.5 * exp(-pow((gone - uReach * 0.8) / (uReach * 0.6), 2.0)) * uPointer.z;
    // Held, the near ones gather into a swirl; let go, they fly out and come back.
    float reach_ = uView.z * far * exp(-gone * gone / 0.42) * (0.6 + 0.4 * own(11));
    if (abs(reach_) > 0.001) {
      vec2 e = P - hand;
      float orbit = 0.05 + 0.17 * own(12);
      float go = own(13) * TAU + uTime * 1.6 / (0.5 + 3.0 * orbit);
      vec2 ring = hand + orbit * vec2(cos(go), sin(go));
      if (reach_ > 0.0) {
        P = mix(P, ring, reach_);
        along = normalize(mix(along, vec2(-sin(go), cos(go)), reach_) + 1e-4);
      } else P -= e * reach_ * 1.5;
      lit += abs(reach_) * 0.5;
    }
    for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
      vec2 w = P + vec2(0.5 * wide(), 0.5) + uMove - uWaves[i].xy;
      float ring = bell((length(w) - uWaves[i].z * 0.75 + 0.05 * p.z) / 0.09) * exp(-uWaves[i].z * 0.5);
      lit += 1.1 * ring;
      roll += 3.0 * smoothstep(-0.1, 0.15, uWaves[i].z * 0.75 - length(w)) * exp(-uWaves[i].z * 1.2);
      P += normalize(w + 1e-4) * ring * 0.012;
    }
    float size = uForm.x * far * uScale * (k == 0 ? 1.0 : 0.82);
    len = size * (0.018 + 0.045 * own(14) * own(14) * own(14) + 0.01 * own(15));
    thick = len * mix(0.13, 0.32, own(16)) * (0.6 + 0.4 * abs(cos(roll)));
    blur = uMore.z * (k < 2 ? 0.0 : k == 2 ? 0.0055 : 0.011) + max(p.z - 0.8, 0.0) * 0.002 * uMore.z;
    float deep = k == 0 ? 1.0 : k == 1 ? 0.72 : k == 2 ? 0.5 : 0.42;
    a = deep * smoothstep(0.0, 0.07, s + 1.0) * smoothstep(1.0, 0.93, s);
    // It opens ribbon by ribbon, each drawn in from one side.
    a *= smoothstep(0.0, 0.15, uOpen * 2.6 - float(k) * 0.35 - (s + 1.0) * 0.5);
    vInk = vec4(ramp(clamp(0.25 * float(k) + 0.45 * (s * 0.5 + 0.5) + 0.3 * (own(17) - 0.5), 0.0, 1.0)), a);
    float px = 1.0 / uResolution.y;
    float grow = blur * 1.6 + px;
    vBit = vec4(corner * vec2(len + grow, thick + grow) / vec2(len, thick), 0, lit);
    vBody = vec4(roll, len, thick, blur + px);
    len += grow; thick += grow;
  }
  vec2 at_ = P + uMove + along * corner.x * len + vec2(-along.y, along.x) * corner.y * thick;
  gl_Position = vec4(at_.x / wide() * 2.0, -at_.y * 2.0, 0, 1);
}`;

const fragment = `
uniform vec4 uMore;
in vec4 vInk;
in vec4 vBit;
in vec4 vBody;
void main() {
  if (vInk.a <= 0.002) discard;
  vec2 q = vBit.xy;
  if (vBit.z > 0.5) {
    float px = 1.2 / vBody.x;
    float mark = vBit.z > 1.5 ? smoothstep(0.35 + px, 0.35, length(q)) : max(step(abs(q.x), px) * step(abs(q.y), 0.9), step(abs(q.y), px) * step(abs(q.x), 0.9));
    vec2 f = abs(q);
    float frame = step(abs(max(f.x, f.y) - 2.2), px) * step(1.4, min(f.x, f.y)) * vBit.w;
    lit(vInk.rgb, max(mark, frame) * vInk.a * 0.8, 0.0);
    return;
  }
  float roll = vBody.x;
  // An uneven sliver: widest before its middle, pointed at both ends, with a ridge along it.
  float peak = 0.25 * sin(vBody.y * 900.0);
  float w = q.x < peak ? (q.x + 1.0) / (1.0 + peak) : (1.0 - q.x) / (1.0 - peak);
  float ridge = 0.55 * cos(roll) * w;
  float px = vBody.w;
  float out_ = (w - abs(q.y)) * vBody.z * 0.93;
  float inside = smoothstep(-px, px, out_);
  // Two faces, each lit by how it is turned; on glass the far side shows through.
  float face = q.y > ridge ? sin(roll) : -sin(roll) * 0.8 + 0.2 * cos(roll * 2.0);
  face = mix(0.5, 0.5 + 0.5 * face, 1.0 / (1.0 + px * 300.0));
  float line = max(px, 0.0011);
  float rim = exp(-pow(max(out_, 0.0) / (line * 1.1), 2.0)) + 0.7 * exp(-pow((q.y - ridge) * vBody.z / line, 2.0));
  float sharp = clamp(0.0035 / px, 0.0, 1.0);
  float glint = pow(max(sin(roll * 1.7 + vBody.y * 500.0), 0.0), 40.0) * sharp;
  float lit_ = vBit.w;
  float body, hot;
  if (uMore.x > 0.5) {
    body = 0.06 + 0.8 * pow(face, 3.0) + 0.2 * rim;
    hot = clamp(pow(face, 8.0) + glint + 0.3 * rim * face, 0.0, 1.0);
  } else {
    body = 0.07 + 0.2 * face * face + rim * (0.22 + 0.5 * face * face);
    hot = clamp(0.3 * rim * face + glint, 0.0, 1.0);
  }
  body += glint * 1.1;
  body *= 1.0 + 1.4 * lit_;
  hot = clamp(hot + 0.3 * lit_, 0.0, 1.0);
  // Out of focus the same light is spread over more of the box.
  body *= mix(0.55, 1.0, sharp);
  lit(vInk.rgb, inside * body * vInk.a, hot);
}`;

const marks = 34;
/** The view leans after the pointer and the swirl winds up on springs of their own. */
const springs = () => ({ x: 0, y: 0, swirl: 0, speed: 0 });

const shards = (): SpectrumStyle => {
  let now_ = springs();
  return {
    vertex,
    fragment,
    holds: (look) => look.holdToGather,
    uniforms({ now, seconds, fresh, scene: { settings: look, width, height, still } }) {
      if (fresh || still) now_ = springs();
      const ease = 1 - Math.exp(-seconds * 3);
      const pull = now.near * look.pointerPull * look.lean;
      now_.x += (-(now.x - width / height / 2) * pull - now_.x) * ease;
      now_.y += (-(now.y - 0.5) * pull - now_.y) * ease;
      // It winds up calmly, and springs past its rest when it is let go, which scatters them.
      for (let left = Math.min(seconds, 0.1); left > 1e-4; left -= 0.01) {
        const step = Math.min(left, 0.01);
        const [pace, calm] = now.held ? [14, 8] : [42, 5];
        now_.speed += (((now.held ? 1 : 0) - now_.swirl) * pace - now_.speed * calm) * step;
        now_.swirl += now_.speed * step;
      }
      return {
        uForm: [look.shardSize, look.spread, look.twist, look.billow],
        uMore: [
          look.material === "chrome" ? 1 : 0,
          ["full", "left", "right", "center"].indexOf(look.placement),
          look.depthBlur,
          look.count,
        ],
        uView: [now_.x, now_.y, clamp(now_.swirl, -1, 1)],
        uMarks: 0,
      };
    },
    strips({ gl, scene: { settings: look, coarse }, eased }, set) {
      const many = look.count * (coarse ? 0.6 : 1) * (eased > 3 ? 0.8 : 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(many));
      if (look.markers === "none") return;
      set({ uMarks: look.markers === "plus" ? 1 : 2 });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, marks);
    },
  };
};

/** Draws the shards style, or nothing without WebGL2. */
export const createShards = (canvas: HTMLCanvasElement) => spectrumPainter(shards())(canvas);
