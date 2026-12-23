// The product stage: loads a glTF model, frames it whatever its size, and stands it in a room of
// light over a soft shadow worked out from its own shape.
import type { Box3, Mesh, Object3D, Texture, WebGLRenderTarget } from "three";
import type { CreateDrawing, Stage } from "../../lib/scene-3d/stage";
import { freeObject } from "../../lib/scene-3d/stage";
import type { Turn } from "../../lib/scene-3d/turn";
import { createLights } from "../../lib/stage-light/stage-light";
import { readSpringToken, tokenMs } from "../../system/spring-curve";
import type { ModelLook } from "./styles";

export type ModelSettings = ModelLook & {
  src: string;
  /** Nothing moves, not even once: the picture reduced motion shows when there is no poster. */
  still: boolean;
  /** It has been paused: it still answers a hand. */
  paused: boolean;
};

/** What the component and the scene both hold. */
export interface ModelShared {
  turn: Turn;
  /** How much larger than its first view the model is, and where the pointer is, −1 to 1. */
  view: { zoom: number; x: number; y: number };
  /** How much of the file has come, 0 to 1, and its whole size in bytes when that is known. */
  progress(share: number, bytes: number): void;
}

const degrees = Math.PI / 180;
/** The lens, in degrees: long, so a product keeps its true shape. */
const lens = 26;

/** A copy of the model that writes how near it is to the floor, seen from below. */
const nearVertex = /* glsl */ `
varying float high;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  high = at.y;
  gl_Position = projectionMatrix * viewMatrix * at;
}`;
// What stands on the floor shades it fully, and what is far above it hardly at all.
const nearFragment = /* glsl */ `
varying float high;
void main() {
  gl_FragColor = vec4(exp(-max(0.0, high) * 11.0), exp(-max(0.0, high) * 2.6), 0.0, 1.0);
}`;
const flatVertex = /* glsl */ `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
// The near shade stays tighter than the far one.
const blurFragment = /* glsl */ `
varying vec2 at;
uniform sampler2D map;
uniform vec2 way;
uniform vec2 reach;
void main() {
  vec2 sum = vec2(0.0);
  vec2 all = vec2(0.0);
  for (int i = -14; i <= 14; i++) {
    float x = float(i) / 14.0;
    float w = exp(-x * x * 3.5);
    sum.x += texture2D(map, at + way * x * reach.x).x * w;
    sum.y += texture2D(map, at + way * x * reach.y).y * w;
    all += w;
  }
  gl_FragColor = vec4(sum / all, 0.0, 1.0);
}`;
const shadeVertex = /* glsl */ `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// It was seen from below, so it is laid down the other way up.
// The far shade falls away from the light, as a lamp's shadow does.
const shadeFragment = /* glsl */ `
varying vec2 at;
uniform sampler2D map;
uniform float strength;
uniform float lift;
uniform vec2 thrown;
void main() {
  vec2 p = vec2(at.x, 1.0 - at.y);
  vec2 shade = texture2D(map, p).xy;
  float far = texture2D(map, p - thrown).y;
  float dark = shade.x * mix(0.62, 0.12, lift) + mix(shade.y, far, 0.6) * mix(0.5, 0.42, lift);
  vec2 edge = smoothstep(0.0, 0.12, at) * smoothstep(1.0, 0.88, at);
  gl_FragColor = vec4(vec3(0.0), clamp(dark * strength * 1.6, 0.0, 0.92) * edge.x * edge.y);
}`;

/** The room behind the model: a wall that runs down into the floor without a line. */
// The sun comes in low through the slats of a door and lies across the wall in bars.
// A trace of grain, so a slow change of tone never shows as bands.
const roomFragment = /* glsl */ `
varying vec2 at;
uniform float share[4];
uniform float bright;
uniform float shape;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vec2((at.x - 0.5) * shape, at.y);
  float floor_ = smoothstep(0.42, 0.16, at.y);
  float pool = exp(-dot((p - vec2(0.0, 0.24)) * vec2(1.35, 3.2), (p - vec2(0.0, 0.24)) * vec2(1.35, 3.2)));
  float halo = exp(-dot((p - vec2(0.0, 0.55)) * 1.7, (p - vec2(0.0, 0.55)) * 1.7));
  float corner = smoothstep(1.25, 0.2, length(p - vec2(0.0, 0.5)));

  vec3 studio = mix(vec3(0.80, 0.80, 0.81), vec3(0.95, 0.95, 0.945), halo);
  studio = mix(studio, vec3(0.90, 0.895, 0.885), floor_) + pool * 0.05;

  vec3 dawn = mix(vec3(0.95, 0.72, 0.60), vec3(0.80, 0.68, 0.76), smoothstep(0.25, 1.05, at.y));
  dawn = mix(dawn, vec3(0.86, 0.60, 0.48), floor_);
  float slant = p.x * 0.42 + at.y * 1.05;
  float bars = smoothstep(-0.32, 0.12, sin(slant * 34.0));
  float beam = smoothstep(0.42, 0.52, slant) * smoothstep(1.24, 1.08, slant) * smoothstep(0.95, 0.2, abs(p.x + 0.12));
  dawn += vec3(0.20, 0.15, 0.07) * bars * beam * (1.0 - floor_ * 0.8) + pool * vec3(0.1, 0.07, 0.03);

  vec3 dusk = mix(vec3(0.62, 0.30, 0.38), vec3(0.13, 0.13, 0.30), smoothstep(0.22, 0.86, at.y));
  dusk = mix(dusk, vec3(0.16, 0.12, 0.24), floor_ * 0.9) + pool * vec3(0.12, 0.07, 0.12);

  vec3 lamp = vec3(0.075, 0.045, 0.035) + halo * vec3(0.30, 0.14, 0.045);
  lamp = mix(lamp, vec3(0.11, 0.06, 0.035), floor_ * 0.6) + pool * vec3(0.34, 0.17, 0.055);

  vec3 c = studio * share[0] + dawn * share[1] + dusk * share[2] + lamp * share[3];
  c *= mix(0.84, 1.0, corner) * mix(0.72, 1.12, clamp((bright - 0.4) / 1.4, 0.0, 1.0)) * 1.04;
  c += (grain(gl_FragCoord.xy) - 0.5) / 128.0;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** What a file has to end in, when its address ends in anything. */
const readable = (src: string) => {
  const [path = ""] = src.split(/[?#]/);
  const ending = /\.([a-z0-9]{2,5})$/i.exec(path.split("/").pop() ?? "")?.[1]?.toLowerCase();
  return src.startsWith("data:") || !ending || ending === "glb" || ending === "gltf";
};

const load = async (src: string, shared: ModelShared): Promise<Object3D> => {
  if (!readable(src)) throw new Error("Use a .glb or .gltf file.");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const file = await new GLTFLoader().loadAsync(src, ({ loaded, total }) =>
    shared.progress(total ? Math.min(1, loaded / total) : 0, total),
  );
  return file.scene;
};

/** The shadow a model leaves on the floor, blurred twice: close beneath it and far around it. */
const contact = async ({ renderer }: Stage<ModelShared>, model: Object3D, reach: number) => {
  const {
    Color: Ink,
    HalfFloatType,
    Mesh,
    OrthographicCamera,
    PlaneGeometry,
    ShaderMaterial,
    Vector2,
    WebGLRenderTarget,
  } = await import("three");
  const size = 384;
  const target = () => new WebGLRenderTarget(size, size, { type: HalfFloatType });
  const [seen, half, map] = [target(), target(), target()];
  const below = new OrthographicCamera(-reach, reach, reach, -reach, 0, 4);
  below.up.set(0, 0, 1);
  below.position.set(0, -0.01, 0);
  below.lookAt(0, 1, 0);
  const near = new ShaderMaterial({ vertexShader: nearVertex, fragmentShader: nearFragment });
  const blur = new ShaderMaterial({
    vertexShader: flatVertex,
    fragmentShader: blurFragment,
    uniforms: {
      map: { value: seen.texture },
      way: { value: new Vector2(1, 0) },
      reach: { value: new Vector2(0.03, 0.17) },
    },
    depthTest: false,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), blur);
  sheet.frustumCulled = false;
  const [clear, alpha] = [renderer.getClearColor(new Ink()), renderer.getClearAlpha()];
  renderer.setClearColor(0, 0);
  // The model alone is drawn, with its own materials set aside for the length of one picture.
  const own = new Map<Mesh, Mesh["material"]>();
  model.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    own.set(mesh, mesh.material);
    mesh.material = near;
  });
  renderer.setRenderTarget(seen);
  renderer.render(model, below);
  for (const [mesh, material] of own) mesh.material = material;
  const pass = (from: Texture, way: readonly [number, number], to: WebGLRenderTarget) => {
    blur.uniforms.map = { value: from };
    blur.uniforms.way = { value: new Vector2(...way) };
    renderer.setRenderTarget(to);
    renderer.render(sheet, below);
  };
  pass(seen.texture, [1, 0], half);
  pass(half.texture, [0, 1], map);
  renderer.setRenderTarget(null);
  renderer.setClearColor(clear, alpha);
  for (const gone of [seen, half, sheet.geometry, near, blur]) gone.dispose();

  const shade = new Mesh(
    new PlaneGeometry(reach * 2, reach * 2),
    new ShaderMaterial({
      vertexShader: shadeVertex,
      fragmentShader: shadeFragment,
      uniforms: {
        map: { value: map.texture },
        strength: { value: 0 },
        lift: { value: 0 },
        thrown: { value: new Vector2() },
      },
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.renderOrder = -1;
  return { shade, map };
};

/** A value on a spring, moved on a step at a time. */
const sprung = (value = 0) => ({ value, speed: 0 });
const pull = (
  spring: ReturnType<typeof sprung>,
  goal: number,
  [stiff, damp]: readonly [number, number],
  seconds: number,
) => {
  const steps = Math.max(1, Math.ceil(seconds * 240));
  for (let i = 0; i < steps; i += 1) {
    spring.speed += ((stiff * (goal - spring.value) - damp * spring.speed) * seconds) / steps;
    spring.value += (spring.speed * seconds) / steps;
  }
  if (Math.abs(goal - spring.value) + Math.abs(spring.speed) > 0.0005) return true;
  // It ends exactly where it was going, so the same settings always show the same picture.
  Object.assign(spring, { value: goal, speed: 0 });
  return false;
};

export const createModel: CreateDrawing<ModelSettings, ModelShared> = async (stage, first) => {
  const { scene, camera, renderer, shared, host } = stage;
  const three = await import("three");
  const {
    Box3,
    DirectionalLight,
    Group,
    Mesh,
    NeutralToneMapping,
    PlaneGeometry,
    ShaderMaterial,
    Vector3,
  } = three;
  const [model, lights] = await Promise.all([load(first.src, shared), createLights(stage)]).catch(
    (problem) => {
      console.error(problem instanceof Error ? problem.message : problem);
      throw problem;
    },
  );
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;

  // Any model stands on the floor, in the middle, its longer side 1.
  model.updateWorldMatrix(true, true);
  const box: Box3 = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  let round = 0;
  /** How far it reaches at each height, which is what decides how near the camera can stand. */
  const bands = new Array<number>(25).fill(0);
  const corner = new Vector3();
  model.traverse((node) => {
    const mesh = node as Mesh;
    const places = mesh.isMesh ? mesh.geometry.getAttribute("position") : undefined;
    if (!places) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // How far it reaches from its middle as it turns, from a share of its points.
    const every = Math.max(1, Math.floor(places.count / 4000));
    for (let i = 0; i < places.count; i += every) {
      corner.fromBufferAttribute(places, i).applyMatrix4(mesh.matrixWorld);
      const wide = Math.hypot(corner.x - middle.x, corner.z - middle.z);
      round = Math.max(round, wide);
      const band = Math.floor(((corner.y - box.min.y) / (size.y || 1)) * (bands.length - 1));
      bands[band] = Math.max(bands[band] ?? 0, wide);
    }
  });
  const unit = 1 / Math.max(size.y, round * 2, 1e-6);
  const tall = size.y * unit;
  round *= unit;
  const rings = bands.map((wide, i) => [wide * unit, (i / (bands.length - 1)) * tall] as const);
  model.position.sub(new Vector3(middle.x, box.min.y, middle.z)).multiplyScalar(unit);
  model.scale.multiplyScalar(unit);
  const body = new Group();
  body.add(model);
  body.updateWorldMatrix(true, true);
  const { shade, map } = await contact(stage, body, Math.max(round * 2.1, 0.5));
  // `spin` turns with the hand, `body` leans and floats on it, and the shadow stays on the floor.
  const spin = new Group();
  spin.add(body, shade);
  scene.add(spin);

  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, far: 5 });
  sun.target.position.set(0, tall / 2, 0);
  scene.add(sun, sun.target);

  const room = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: flatVertex,
      fragmentShader: roomFragment,
      uniforms: { share: { value: [1, 0, 0, 0] }, bright: { value: 1 }, shape: { value: 1 } },
      depthTest: false,
      depthWrite: false,
    }),
  );
  room.frustumCulled = false;
  room.renderOrder = -2;
  scene.add(room);

  let settings = first;
  const spring = readSpringToken(host, "--spring-gentle", [260, 30]);
  const slow = [spring[0] * 0.3, spring[1] * 0.42] as const;
  const times = {
    intro: tokenMs(host, "--duration-trace", 1200) / 1000,
    fade: tokenMs(host, "--duration-slow", 320) / 1000,
  };
  const rise = sprung(0);
  const whirl = sprung(0);
  const lean = { x: sprung(), y: sprung() };
  const zoom = sprung(1);
  let [age, bob, swell] = [0, 0, 0];
  let begun = first.still || first.intro === "none";
  if (begun) rise.value = whirl.value = 1;

  /** Where the camera stands and looks for the first view, so the model fills `fit` of the stage. */
  const stand = () => {
    const tilt = settings.startTilt * degrees;
    const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
    const half = Math.tan((lens / 2) * degrees) * settings.fit;
    let [far, eye] = [4, tall / 2];
    for (let step = 0; step < 24; step += 1) {
      let [low, high, wide] = [Infinity, -Infinity, 0];
      for (const [reach, y] of rings) {
        for (const z of [-reach, reach]) {
          const seen = ((y - eye) * cos - z * sin) / (far - z * cos - (y - eye) * sin);
          low = Math.min(low, seen);
          high = Math.max(high, seen);
        }
        wide = Math.max(wide, reach / (far - (y - eye) * sin));
      }
      const most = Math.max((high - low) / 2, wide / camera.aspect);
      eye += (((high + low) / 2) * far) / cos;
      far = Math.max(round * 1.2, far * (most / half));
    }
    return { far, eye };
  };
  let place = stand();

  const aim = () => {
    const { far, eye } = place;
    const tilt = settings.startTilt * degrees;
    const up = Math.min(88 * degrees, tilt + shared.turn.tilt);
    const away = far / zoom.value;
    camera.fov = lens;
    camera.near = Math.max(0.05, away - 3);
    camera.far = away + 6;
    camera.position.set(0, eye + Math.sin(up) * away, Math.cos(up) * away);
    camera.lookAt(0, eye, 0);
    camera.updateProjectionMatrix();
  };

  return {
    update(next) {
      settings = next;
      lights.set(next.light, next.brightness);
      room.visible = next.backdrop === "room";
      place = stand();
      if (next.intro === "none" || next.still) {
        begun = true;
        rise.value = whirl.value = 1;
      }
    },
    resize() {
      room.material.uniforms.shape = { value: camera.aspect };
      place = stand();
    },
    frame(seconds) {
      const { turn, view } = shared;
      const { still, intro } = settings;
      let moving = lights.move(still ? 10 : seconds);
      if (turn.move(seconds, 0)) moving = true;
      age += seconds;
      if (!begun) {
        // Its springs start from the first frame that shows, so none of the way in is missed.
        begun = true;
        age = 0;
      }
      if (pull(rise, 1, slow, still ? 2 : seconds)) moving = true;
      if (pull(whirl, 1, [slow[0] * 0.55, slow[1] * 0.9], still ? 2 : seconds)) moving = true;
      if (pull(zoom, view.zoom, spring, seconds)) moving = true;

      const drifts = !still && !settings.paused && settings.float > 0;
      swell += ((drifts ? 1 : 0) - swell) * (1 - Math.exp(-seconds * 2.4));
      if (drifts) bob += seconds;
      if (drifts || swell > 0.002) moving = true;
      const float = settings.float * swell;
      const up = float * tall * 0.052 * (0.62 + 0.38 * Math.sin(bob * 1.25));
      const from = intro === "rise" ? (1 - rise.value) * -0.26 * tall : 0;
      const high = Math.max(from, up + from);
      body.position.y = high;

      const reach = still ? 0 : settings.lean * 0.5;
      const [lx, ly] = [view.x * reach, view.y * reach];
      if (pull(lean.x, lx, slow, seconds) || pull(lean.y, ly, slow, seconds)) moving = true;
      // The lean is the viewer's, however far the model has turned.
      spin.rotation.set(0, turn.yaw - (intro === "spin" ? (1 - whirl.value) * 4.4 : 0), 0);
      const back = spin.rotation.y;
      body.rotation.set(
        lean.y.value * Math.cos(back) - Math.sin(back) * -lean.x.value,
        0,
        -(lean.x.value * Math.cos(back)) + Math.sin(back) * lean.y.value,
      );

      const { uniforms } = shade.material;
      const share = Math.min(1, Math.max(0, high / (tall * 0.052)) * 0.9);
      uniforms.lift = { value: share };
      uniforms.strength = {
        value: settings.shadow * 2 * (intro === "rise" ? Math.max(0, rise.value) ** 2 : 1),
      };
      const [cos, sin] = [Math.cos(back), Math.sin(back)];
      const [cx, cz] = [-lights.from.x * 0.05, -lights.from.z * 0.05];
      uniforms.thrown = { value: { x: cx * cos - cz * sin, y: cx * sin + cz * cos } };

      sun.position.copy(lights.from).multiplyScalar(2.2).add(sun.target.position);
      sun.color.copy(lights.tint);
      sun.intensity = lights.power * 0.75;
      room.material.uniforms.share = { value: lights.share };
      room.material.uniforms.bright = { value: settings.brightness };
      aim();
      const { style } = renderer.domElement;
      const shown = intro === "none" || still ? 1 : Math.min(1, age / (times.fade * 1.4));
      style.opacity = shown.toFixed(3);
      if (shown < 1) moving = true;
      return moving;
    },
    release() {
      lights.release();
      map.dispose();
      freeObject(model);
    },
  };
};
