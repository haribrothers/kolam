// The rooms Kolam's 3D scenes stand in. Metal looks like metal only when it has something to
// reflect, so each light is a whole room worked out from the direction one looks in: nothing is
// fetched. The room is blurred once for each roughness, and then costs a scene next to nothing.
import type { Color, Scene, Vector3, WebGLRenderTarget } from "three";
import type { Stage } from "../scene-3d/stage";

/** The rooms a scene can be lit by. */
export type StageLightName = "studio" | "dawn" | "dusk" | "lamp";

const names: readonly StageLightName[] = ["studio", "dawn", "dusk", "lamp"];

/** Where each room's main light stands, its colour and strength, for what casts a shadow. */
const keys: Record<
  StageLightName,
  {
    from: readonly [number, number, number];
    tint: readonly [number, number, number];
    power: number;
  }
> = {
  studio: { from: [-0.62, 1, 0.62], tint: [1, 0.98, 0.95], power: 2.2 },
  dawn: { from: [-1, 0.52, 0.42], tint: [1, 0.68, 0.44], power: 3 },
  dusk: { from: [0.95, 0.62, 0.3], tint: [0.66, 0.68, 1], power: 2.2 },
  lamp: { from: [0.42, 0.66, 0.78], tint: [1, 0.6, 0.26], power: 2.6 },
};

const vertex = /* glsl */ `
varying vec3 way;
void main() {
  way = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragment = /* glsl */ `
varying vec3 way;
uniform float share[4];

// A soft-edged panel of light, by where it stands round the viewer and how high.
float panel(vec2 at, vec2 middle, vec2 reach, float soft) {
  vec2 off = abs(at - middle) - reach;
  return smoothstep(soft, -soft, off.x) * smoothstep(soft, -soft, off.y);
}
// A round lamp.
float round_(vec3 d, vec2 at, float size, float soft) {
  vec3 c = vec3(sin(at.x) * cos(at.y), sin(at.y), cos(at.x) * cos(at.y));
  return smoothstep(size + soft, size - soft, acos(clamp(dot(d, c), -1.0, 1.0)));
}

// A white room: a wide window of light on the left, a tall slim one on the right, black flags
// between them that give metal its dark edges, and a row of round lamps like the dots of a kolam.
vec3 studio(vec3 d, vec2 at) {
  vec3 c = mix(vec3(0.17, 0.165, 0.16), vec3(0.62, 0.63, 0.65), smoothstep(-0.5, 0.9, d.y));
  c *= 1.0 - 0.82 * panel(at, vec2(0.62, 0.1), vec2(0.2, 1.0), 0.16);
  c *= 1.0 - 0.8 * panel(at, vec2(-1.95, 0.2), vec2(0.32, 1.1), 0.2);
  c *= 1.0 - 0.7 * panel(at, vec2(2.2, 0.0), vec2(0.36, 1.2), 0.25);
  // The table in front throws light back up, which rounds the underside of a bowl.
  c += vec3(1.0, 0.95, 0.88) * 1.5 * exp(-pow(length((at - vec2(-0.5, -0.62)) / vec2(0.8, 0.26)), 2.0));
  c *= 1.0 - 0.55 * exp(-pow((at.y + 0.16) / 0.11, 2.0));
  c += vec3(1.0, 0.985, 0.96) * 8.5 * panel(at, vec2(-0.98, 0.62), vec2(0.46, 0.36), 0.035);
  c += vec3(0.93, 0.97, 1.0) * 7.0 * panel(at, vec2(1.32, 0.3), vec2(0.09, 0.78), 0.03);
  c += vec3(1.0) * 3.2 * smoothstep(0.86, 0.96, d.y);
  for (int i = 0; i < 7; i++)
    c += vec3(1.0, 0.96, 0.9) * 13.0
      * round_(d, vec2(-0.42 + 0.14 * float(i), 0.2), 0.026, 0.006);
  return c;
}

// First light through a slatted doorway: a low sun, rose along the ground and pale blue above.
vec3 dawn(vec3 d, vec2 at) {
  vec3 c = mix(vec3(0.5, 0.2, 0.13), vec3(1.35, 0.6, 0.36), smoothstep(-0.7, 0.0, d.y));
  c = mix(c, vec3(0.92, 0.62, 0.66), smoothstep(0.0, 0.3, d.y));
  c = mix(c, vec3(0.32, 0.42, 0.72), smoothstep(0.2, 0.9, d.y));
  c += vec3(1.0, 0.6, 0.38) * 1.5 * exp(-pow(length((at - vec2(-0.7, -0.6)) / vec2(0.7, 0.26)), 2.0));
  c *= 1.0 - 0.5 * exp(-pow((at.y + 0.18) / 0.12, 2.0));
  float slats = smoothstep(-0.25, 0.25, sin(at.x * 26.0) + 0.35);
  float door = panel(at, vec2(-1.12, 0.34), vec2(0.55, 0.5), 0.05);
  c *= 1.0 - 0.6 * panel(at, vec2(0.75, 0.2), vec2(0.4, 1.1), 0.3);
  c += vec3(1.0, 0.62, 0.32) * 9.0 * door * slats;
  c += vec3(1.0, 0.8, 0.55) * 26.0 * round_(d, vec2(-1.05, 0.3), 0.13, 0.04);
  c += vec3(1.0, 0.45, 0.4) * 1.6 * panel(at, vec2(1.7, 0.1), vec2(0.14, 0.7), 0.1);
  return c;
}

// After sunset: deep blue overhead, the last red along one side and a cool window on the other.
vec3 dusk(vec3 d, vec2 at) {
  vec3 c = mix(vec3(0.05, 0.04, 0.09), vec3(0.09, 0.12, 0.36), smoothstep(-0.4, 0.8, d.y));
  c += vec3(0.55, 0.2, 0.32) * 0.9 * exp(-pow(length((at - vec2(-0.6, -0.55)) / vec2(0.7, 0.24)), 2.0));
  float west = exp(-pow((at.x + 1.35) / 0.75, 2.0));
  float low = exp(-pow((at.y - 0.06) / 0.2, 2.0));
  c += vec3(1.0, 0.24, 0.16) * 5.5 * west * low;
  c += vec3(0.95, 0.4, 0.62) * 1.7 * west * exp(-pow((at.y - 0.4) / 0.26, 2.0));
  c += vec3(0.5, 0.62, 1.0) * 6.0 * panel(at, vec2(1.12, 0.58), vec2(0.3, 0.42), 0.04);
  c += vec3(0.8, 0.86, 1.0) * 15.0 * round_(d, vec2(0.24, 0.62), 0.06, 0.01);
  return c;
}

// A dark room with oil lamps: small flames low in front, the warm air round them, and a breath of
// blue night from behind, which draws the edge of what stands there.
vec3 lamp(vec3 d, vec2 at) {
  vec3 c = mix(vec3(0.075, 0.03, 0.012), vec3(0.02, 0.013, 0.013), smoothstep(-0.5, 0.7, d.y));
  c += vec3(1.0, 0.42, 0.12) * 1.5 * exp(-pow(length(at - vec2(0.45, 0.2)) / 0.75, 2.0));
  c += vec3(1.0, 0.45, 0.14) * 1.1 * exp(-pow(length((at - vec2(0.35, -0.6)) / vec2(0.8, 0.24)), 2.0));
  for (int i = 0; i < 9; i++) {
    float f = float(i);
    vec2 flame = vec2(-1.5 + f * 0.37, 0.1 + 0.1 * sin(f * 2.1));
    vec2 off = (at - flame) / vec2(0.034, 0.1);
    off.x *= 1.0 + max(0.0, off.y) * 0.9;
    c += vec3(1.0, 0.6, 0.22) * 34.0 * smoothstep(1.15, 0.75, length(off));
  }
  c += vec3(1.0, 0.56, 0.2) * 11.0 * panel(at, vec2(0.5, 0.95), vec2(0.42, 0.16), 0.12);
  c += vec3(0.22, 0.34, 0.8) * 1.6 * panel(at, vec2(-2.25, 0.4), vec2(0.22, 0.8), 0.2);
  return c;
}

void main() {
  vec3 d = normalize(way);
  vec2 at = vec2(atan(d.x, d.z), asin(clamp(d.y, -1.0, 1.0)));
  vec3 c = vec3(0.0);
  if (share[0] > 0.0) c += share[0] * studio(d, at);
  if (share[1] > 0.0) c += share[1] * dawn(d, at);
  if (share[2] > 0.0) c += share[2] * dusk(d, at);
  if (share[3] > 0.0) c += share[3] * lamp(d, at);
  gl_FragColor = vec4(c, 1.0);
}`;

export interface StageLights {
  /** The room the scene is in, and how bright it is. The first is there at once. */
  set(light: StageLightName, brightness: number): void;
  /** Fades from one room to the next. Returns true while it does. */
  move(seconds: number): boolean;
  /** Where the main light comes from, its colour, and its strength with the brightness in it. */
  readonly from: Vector3;
  readonly tint: Color;
  readonly power: number;
  /** How much of each room is there now: studio, dawn, dusk and lamp. */
  readonly share: readonly number[];
  release(): void;
}

/** How long one room takes to become another, in seconds, and in how many steps. */
const [fade, steps] = [0.45, 12];

/** Puts a scene in a room of light. */
export const createLights = async ({
  scene,
  renderer,
}: Pick<Stage, "scene" | "renderer">): Promise<StageLights> => {
  const three = await import("three");
  const {
    BackSide,
    Color: Ink,
    Mesh,
    PMREMGenerator,
    ShaderMaterial,
    SphereGeometry,
    Vector3,
  } = three;
  const generator = new PMREMGenerator(renderer);
  const room: Scene = new three.Scene();
  const share = { value: [0, 0, 0, 0] };
  const walls = new Mesh(
    new SphereGeometry(5, 48, 32),
    new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: { share },
    }),
  );
  room.add(walls);
  let made: WebGLRenderTarget | undefined;
  let from: readonly number[] | undefined;
  let goal: readonly number[] = share.value;
  let [passed, step, bright] = [fade, steps, 1];
  const place = new Vector3();
  const tint = new Ink();
  let power = 0;

  const paint = () => {
    place.set(0, 0, 0);
    const mixed = [0, 0, 0];
    power = 0;
    names.forEach((name, i) => {
      const part = share.value[i] ?? 0;
      const key = keys[name];
      place.addScaledVector(new Vector3(...key.from).normalize(), part);
      key.tint.forEach((value, k) => {
        mixed[k] = (mixed[k] ?? 0) + value * part;
      });
      power += key.power * part;
    });
    place.normalize();
    tint.setRGB(mixed[0] ?? 1, mixed[1] ?? 1, mixed[2] ?? 1);
    const next = generator.fromScene(room, 0, 0.1, 10);
    scene.environment = next.texture;
    made?.dispose();
    made = next;
  };

  return {
    from: place,
    tint,
    get power() {
      return power * bright;
    },
    get share() {
      return share.value;
    },
    set(light, brightness) {
      bright = brightness;
      scene.environmentIntensity = brightness;
      const next = names.map((name) => (name === light ? 1 : 0));
      if (next.every((value, i) => value === goal[i])) return;
      goal = next;
      if (!from) {
        from = next;
        share.value = next;
        paint();
        return;
      }
      from = share.value;
      [passed, step] = [0, 0];
    },
    move(seconds) {
      if (passed >= fade || !from) return false;
      passed = Math.min(fade, passed + seconds);
      const now = Math.floor((passed / fade) * steps);
      if (now !== step) {
        step = now;
        const along = now / steps;
        const eased = along * along * (3 - 2 * along);
        const start = from;
        share.value = goal.map((value, i) => (start[i] ?? 0) + (value - (start[i] ?? 0)) * eased);
        paint();
      }
      return passed < fade;
    },
    release() {
      made?.dispose();
      generator.dispose();
      walls.geometry.dispose();
      walls.material.dispose();
    },
  };
};
