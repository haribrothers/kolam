// Draws the particles: one soft-edged mark each, turned and sized by the shader, with a light round
// it when it glows. The cloud works out where they are; this only shows them.
import type { CreateDrawing } from "../../lib/scene-3d/stage";
import { tokenColor } from "../../system/color";
import { readSpringToken, tokenMs } from "../../system/spring-curve";
import {
  type Arrival,
  type Cloud,
  type CloudSettings,
  createCloud,
} from "./particle-morph-cloud.engine";
import { placesFor, type Subject } from "./particle-morph-picture.engine";
import type { Places } from "./particle-morph-sample.engine";
import type { ParticleLook } from "./styles";

export type ParticleSettings = ParticleLook & {
  /** Which subject shows. A change streams them from one to the next. */
  subject: Subject;
  /** Goes up each time the entrance is to play; at 0 they wait to be seen. */
  run: number;
  paused: boolean;
};

export interface ParticleShared {
  /** The pointer, in px from the middle of the stage. */
  pointer: { x: number; y: number } | undefined;
  /** There from the first frame. Without a place it bursts from the middle. */
  burst?: ((x?: number, y?: number) => void) | undefined;
}

const vertex = /* glsl */ `
attribute vec3 look;
uniform vec2 box;
uniform float size;
uniform float ratio;
uniform float room;
varying float turn;
varying float mixed;
varying float shown;
varying float half_;
void main() {
  gl_Position = vec4(position.x / box.x * 2.0, -position.y / box.y * 2.0, 0.0, 1.0);
  float wide = size * look.x * ratio;
  // Room round the mark for its long side, its light and its soft edge.
  gl_PointSize = wide * room + 2.0;
  half_ = (wide * room + 2.0) / wide;
  turn = position.z;
  mixed = look.y;
  shown = look.z;
}`;
/** at is in sizes of the mark, from its middle. */
const shapeOf = /* glsl */ `
varying float turn;
varying float mixed;
varying float shown;
varying float half_;
uniform int mark;
uniform vec3 color;
uniform vec3 highlight;
uniform float veil;
uniform float ratio;
uniform float size;
float outside(vec2 p) {
  if (mark == 0) return length(p) - 0.5;
  float c = cos(turn);
  float s = sin(turn);
  vec2 half_side = vec2(0.46);
  if (mark == 2) {
    p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    half_side = vec2(1.8, 0.34);
  }
  float round_ = mark == 2 ? 0.3 : 0.08;
  vec2 q = abs(p) - half_side + round_;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_;
}`;
const markFragment = /* glsl */ `${shapeOf}
uniform float hot;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * half_;
  float soft = 1.0 / (size * ratio);
  float inside = 1.0 - smoothstep(-soft * 0.5, soft * 0.5, outside(p));
  float a = inside * shown * veil;
  if (a < 0.004) discard;
  // One that gives light is brightest in its middle.
  vec3 ink = mix(color, highlight, mixed);
  ink = mix(ink, vec3(1.0, 0.97, 0.88), hot * smoothstep(0.5, 0.0, length(p)) * 0.75);
  gl_FragColor = vec4(ink * a, a);
}`;
const glowFragment = /* glsl */ `${shapeOf}
uniform float dark;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * half_;
  float far = clamp(length(p) / (half_ * 0.5), 0.0, 1.0);
  float a = pow(1.0 - far, 2.6) * shown * veil * mix(0.1, 0.22, dark);
  // On a dark page the light adds up; on a light one it tints, as light through paper does.
  gl_FragColor = vec4(mix(color, highlight, mixed) * a, a * (1.0 - dark * 0.92));
}`;
const lineVertex = /* glsl */ `
varying vec2 at;
uniform float x;
uniform float wide;
void main() {
  at = position.xy;
  gl_Position = vec4(x * 2.0 - 1.0 + position.x * wide, position.y, 0.0, 1.0);
}`;
const lineFragment = /* glsl */ `
varying vec2 at;
uniform vec3 color;
uniform float shown;
void main() {
  // A thin bright line with its light trailing behind it.
  float core = smoothstep(0.045, 0.0, abs(at.x));
  float trail = at.x > 0.0 ? 0.0 : exp(at.x * 5.0) * 0.16;
  float a = (core * 0.9 + trail) * smoothstep(1.0, 0.55, abs(at.y)) * shown;
  gl_FragColor = vec4(color * a, a);
}`;

const marks = ["pulli", "square", "stroke"] as const;

export const createParticles: CreateDrawing<ParticleSettings, ParticleShared> = async (
  stage,
  first,
) => {
  const { scene, shared, host } = stage;
  const {
    BufferAttribute,
    BufferGeometry,
    Color: Ink,
    CustomBlending,
    DynamicDrawUsage,
    Mesh,
    OneFactor,
    OneMinusSrcAlphaFactor,
    PlaneGeometry,
    Points,
    ShaderMaterial,
  } = await import("three");

  let settings = first;
  const token = readSpringToken(host, "--spring-gentle", [120, 14]);
  // Softer than a control's: they drift back rather than snap.
  const spring = [token[0] * 0.55, token[1] * 0.62] as const;
  const fade = tokenMs(host, "--duration-base", 200) / 1000;
  const read = (): CloudSettings => ({ ...settings, spring });
  const box = (): readonly [number, number] => [stage.width, stage.height];

  const uniforms = {
    box: { value: { x: 1, y: 1 } },
    size: { value: 2 },
    ratio: { value: 1 },
    mark: { value: 0 },
    color: { value: new Ink() },
    highlight: { value: new Ink() },
    veil: { value: 1 },
    dark: { value: 0 },
  };
  const paint = {
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  } as const;
  const solid = new ShaderMaterial({
    ...paint,
    vertexShader: vertex,
    fragmentShader: markFragment,
    uniforms: { ...uniforms, room: { value: 1 }, hot: { value: 0 } },
  });
  const light = new ShaderMaterial({
    ...paint,
    vertexShader: vertex,
    fragmentShader: glowFragment,
    uniforms: { ...uniforms, room: { value: 9 } },
  });
  const line = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      ...paint,
      vertexShader: lineVertex,
      fragmentShader: lineFragment,
      uniforms: {
        x: { value: 0 },
        wide: { value: 0.1 },
        shown: { value: 1 },
        color: { value: uniforms.highlight.value },
      },
    }),
  );
  line.frustumCulled = false;
  line.visible = false;

  let cloud: Cloud | undefined;
  let points: { geometry: InstanceType<typeof BufferGeometry>; all: InstanceType<typeof Points>[] };
  const build = (count: number) => {
    if (cloud?.count === count) return;
    if (cloud) {
      scene.remove(...points.all);
      points.geometry.dispose();
    }
    cloud = createCloud(count, read);
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(cloud.place, 3).setUsage(DynamicDrawUsage),
    );
    geometry.setAttribute("look", new BufferAttribute(cloud.look, 3).setUsage(DynamicDrawUsage));
    const all = [new Points(geometry, light), new Points(geometry, solid)];
    for (const one of all) one.frustumCulled = false;
    points = { geometry, all };
    scene.add(...all, line);
  };

  let places: Places = new Float32Array(0);
  let shown = "";
  let ran = 0;
  /** What is being read now: only the newest asks its answer be used. */
  let asked = 0;
  /** An entrance that plays again starts when the shape has faded. */
  let leaving: (() => void) | undefined;
  let gone = false;
  const keyOf = ({ subject, count }: ParticleSettings) => JSON.stringify([subject, count]);

  const arrive = (how: Arrival) => {
    uniforms.veil.value = 1;
    cloud?.aim(places, how, box());
  };
  const look = async () => {
    const key = keyOf(settings);
    asked += 1;
    const mine = asked;
    const found = await placesFor(settings.subject, settings.count, box());
    if (mine !== asked || gone) return;
    const fresh = !cloud || cloud.count !== settings.count || shown === "";
    build(settings.count);
    places = found;
    const other = shown !== key;
    shown = key;
    if (ran === 0) return;
    if (fresh) arrive("none");
    else if (other) arrive("morph");
    else cloud?.resize(found);
    stage.wake();
  };
  await look();

  shared.burst = (x = 0, y = 0) => {
    cloud?.burst(x, y, settings.burst);
    stage.wake();
  };

  return {
    update(next) {
      settings = next;
      uniforms.size.value = next.size;
      uniforms.mark.value = marks.indexOf(next.mark);
      solid.uniforms.room = { value: next.mark === "stroke" ? 3.8 : 1.3 };
      const [color, highlight, ground] = [
        tokenColor(next.color),
        tokenColor(next.highlightColor),
        "var(--background)",
      ].map((css) => stage.colorOf(css).convertLinearToSRGB());
      if (color) uniforms.color.value.copy(color);
      if (highlight) uniforms.highlight.value.copy(highlight);
      const bright = ground ? ground.r * 0.3 + ground.g * 0.59 + ground.b * 0.11 : 1;
      uniforms.dark.value = bright < 0.5 ? 1 : 0;
      // On a light page the light is in the tint round each one, and its middle stays its own.
      solid.uniforms.hot = { value: next.glow ? uniforms.dark.value : 0 };
      if (points) (points.all[0] as (typeof points.all)[0]).visible = next.glow;
      if (next.run !== ran) {
        const again = ran > 0;
        ran = next.run;
        // The first time there is nothing to clear away.
        if (again) leaving = () => arrive(settings.intro);
        else arrive(next.intro);
      }
      if (keyOf(next) !== shown) void look().catch(() => {});
    },
    resize() {
      uniforms.box.value = { x: stage.width, y: stage.height };
      uniforms.ratio.value = stage.ratio;
      if (shown) void look().catch(() => {});
    },
    frame(seconds) {
      if (!cloud || ran === 0) return false;
      if (leaving) {
        uniforms.veil.value = Math.max(0, uniforms.veil.value - seconds / fade);
        if (uniforms.veil.value === 0) {
          leaving();
          leaving = undefined;
        }
      }
      const going = cloud.step(seconds, shared.pointer);
      for (const name of ["position", "look"])
        points.geometry.getAttribute(name).needsUpdate = true;
      const at = cloud.line;
      line.visible = at !== undefined;
      if (at !== undefined) {
        line.material.uniforms.x = { value: at };
        line.material.uniforms.wide = { value: 70 / stage.width };
        line.material.uniforms.shown = {
          value: Math.min(1, Math.max(0, Math.min(at + 0.08, 1.08 - at) * 9)),
        };
      }
      return going || leaving !== undefined || (settings.drift > 0 && !settings.paused);
    },
    release() {
      gone = true;
      shared.burst = undefined;
      // Only one of them is in the scene when nothing glows.
      for (const one of [solid, light]) one.dispose();
      line.geometry.dispose();
      line.material.dispose();
    },
  };
};
