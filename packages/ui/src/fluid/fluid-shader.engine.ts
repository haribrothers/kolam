// What the looks drawn by one shader share: the trail the pointer leaves, the splashes, the light
// that comes in when it first shows, the finish over the whole picture, and how many pixels the
// graphics card can keep up with.
import {
  type BackgroundPainter,
  type BackgroundScene,
  cardDone,
  clamp,
  pixelRatio,
  shaderKit,
  shaderSurface,
  shaderUniforms,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { FluidLook } from "./styles";

/** The most places the trail holds, and the most splashes at once. */
const trailLength = 12;
const waveCount = 4;

/**
 * The start of each look's shader. `trail(p)` is how strongly the pointer has touched a place, 0 to
 * 1, with the pointer itself last in the list. `uWaves` holds each splash's place, its age in
 * seconds and its reach. `finish(hue, alpha)` adds brightness, grain, the fade at the edges and
 * the entrance, softens the quiet zone and writes the pixel.
 */
export const fluidKit = `${shaderKit}
uniform vec4 uTrail[${trailLength}], uWaves[${waveCount}], uFinish;
uniform float uIn, uSeed;
float trail(vec2 p) {
  float all = 0.0;
  for (int i = 0; i < ${trailLength}; i++) {
    if (uTrail[i].z <= 0.0) continue;
    vec2 d = p - uTrail[i].xy;
    all += uTrail[i].z * exp(-dot(d, d) / max(uTrail[i].w * uTrail[i].w, 1e-5));
  }
  return 1.0 - exp(-all);
}
vec2 fromSeed() { return vec2(hash(vec2(uSeed, 3.1)), hash(vec2(uSeed, 7.7))) * 60.0; }
void finish(vec3 c, float a) {
  vec2 at = gl_FragCoord.xy / uResolution;
  float g = hash(floor(gl_FragCoord.xy / max(1.0, uPx)) + 0.37) - 0.5;
  c *= uFinish.x * (1.0 + g * uFinish.y * 0.75);
  vec2 rim = min(at, 1.0 - at) * vec2(uResolution.x / uResolution.y, 1.0);
  a *= mix(1.0, smoothstep(0.0, 0.5 * uFinish.z + 1e-4, min(rim.x, rim.y)), step(0.001, uFinish.z));
  show(c, a * uFinish.w * uIn);
}
`;

type Scene = BackgroundScene<FluidLook>;
type Values = Record<string, number | readonly number[]>;

/** The share of the canvas's pixels each quality draws: medium is never less than the page's own. */
const qualityShare = (quality: FluidLook["quality"]) =>
  quality === "low" ? 0.5 : quality === "high" ? 1 : Math.max(0.65, 1 / Math.max(1, pixelRatio()));
/** The shares of that a slow graphics card comes down to, one after another. */
const eases = [1, 0.7, 0.5, 0.36, 0.25, 0.18];
/** The most ms a frame may take before it comes down, leaving the page room in a 20 ms frame. */
const pace = 11;

const start = (rest: number) => ({
  time: rest,
  age: 0,
  x: 0.5,
  y: 0.5,
  near: 0,
  trail: [] as { x: number; y: number; heat: number }[],
  waves: [] as { x: number; y: number; age: number; size: number }[],
});
export type FluidMoment = ReturnType<typeof start>;

/**
 * A painter for one look. `uniforms` gives the look's own numbers, and `trial` the same for timing
 * the graphics card before anything shows. `fade` is how many seconds the trail takes to cool,
 * `splash` how long a splash lasts, and `rest` the moment the still frame holds.
 */
export const fluidShader = (
  canvas: HTMLCanvasElement,
  fragmentShader: string,
  {
    uniforms,
    trial,
    more = () => [],
    fade = 1.2,
    splash = 3,
    rest = 20,
    ease = () => 0.12,
  }: {
    uniforms(look: FluidLook, scene: Scene, moment: FluidMoment): Values;
    trial: Values;
    /** Colours after the first three. */
    more?(look: FluidLook): string[];
    fade?: number;
    splash?: number;
    rest?: number;
    /** Seconds the drawing takes to catch up with the pointer. */
    ease?(look: FluidLook): number;
  },
): BackgroundPainter<FluidLook> | undefined => {
  const surface = shaderSurface(canvas, fragmentShader);
  const gl = canvas.getContext("webgl2");
  if (!surface || !gl) return undefined;
  let moment = start(rest);
  let eased = 0;
  let late = 0;

  const wave = (x: number, y: number, size: number) => {
    // The oldest gives way, so quick clicks never pile up into a flash.
    const last = moment.waves.at(-1);
    if (last && last.age < 0.35) return;
    moment.waves = [...moment.waves, { x, y, age: 0, size }].slice(-waveCount);
  };
  const across = (x: number, { width, height, rtl }: Scene) => (rtl ? width - x : x) / height;

  return {
    ownQuiet: true,
    detail: ({ quality }) => qualityShare(quality) * (eases[eased] ?? 1),
    colors: (look) =>
      [look.color1, look.color2, look.color3, ...more(look)].map((color) => tokenColor(color)),
    async ready() {
      // Times this look at the size it will have, smaller and smaller until a frame is quick
      // enough, so it starts at a size this graphics card can keep.
      const { clientWidth = 1, clientHeight = 1 } = canvas.parentElement ?? {};
      const ratio = pixelRatio() * qualityShare("medium");
      const draw = (share: number) => {
        canvas.width = Math.max(1, Math.round(clientWidth * ratio * share));
        canvas.height = Math.max(1, Math.round(clientHeight * ratio * share));
        surface.set({
          uResolution: [canvas.width, canvas.height],
          uPx: 1,
          uTime: rest,
          uCount: 3,
          uIn: 1,
          uFinish: [1, 0, 0, 1],
          ...trial,
        });
        surface.draw();
        return cardDone(gl);
      };
      // From the smallest up, so a slow card never has to draw the big one.
      eased = eases.length - 1;
      await draw(eases[eased] ?? 1);
      while (eased > 0) {
        const next = eases[eased - 1] ?? 1;
        // The best of three counts, as the page is still busy starting and holds some of them up.
        let best = await draw(next);
        for (let i = 0; i < 2 && best > pace; i++) best = Math.min(best, await draw(next));
        if (best > pace) break;
        eased--;
      }
    },
    advance(seconds, scene) {
      const { settings: look, pointer, height } = scene;
      late = seconds > 0.034 ? late + 1 : Math.max(0, late - 0.5);
      if (late > 12 && eased < eases.length - 1) [eased, late] = [eased + 1, 0];
      moment.time += seconds * look.speed;
      moment.age += seconds;
      const here = look.followPointer && pointer.inside;
      if (here) {
        const [x, y] = [across(pointer.x, scene), pointer.y / height];
        // It comes in where the pointer is rather than flying there from where it left.
        const follow =
          moment.near < 0.02 ? 1 : 1 - Math.exp(-seconds / Math.max(0.001, ease(look)));
        moment.x += (x - moment.x) * follow;
        moment.y += (y - moment.y) * follow;
        const last = moment.trail.at(-1);
        const gap = 0.07 * look.pointerSize;
        if (!last || Math.hypot(moment.x - last.x, moment.y - last.y) > gap)
          moment.trail = [...moment.trail, { x: moment.x, y: moment.y, heat: moment.near }].slice(
            1 - trailLength,
          );
      }
      moment.near += ((here ? 1 : 0) - moment.near) * (1 - Math.exp(-seconds * 5));
      const cool = Math.exp(-seconds / fade);
      moment.trail = moment.trail
        .map((one) => ({ ...one, heat: one.heat * cool }))
        .filter(({ heat }) => heat > 0.02);
      moment.waves = moment.waves
        .map((one) => ({ ...one, age: one.age + seconds }))
        .filter(({ age }) => age < splash);
    },
    draw(scene) {
      const { settings: look, palette, still } = scene;
      const now = still ? start(rest) : moment;
      const reach = 0.16 * look.pointerSize;
      const pull = clamp(look.pointerPull, 0, 2);
      const spots = [
        ...now.trail.map(({ x, y, heat }) => [x, y, heat * pull * 0.8, reach]),
        [now.x, now.y, now.near * pull, reach],
      ];
      const list = (rows: number[][], length: number) =>
        Array.from({ length }, (_, i) => rows[i] ?? [0, 0, 0, 0]).flat();
      const colors = palette.colors.map((color) => color.map((channel) => channel / 255));
      surface.set({
        ...shaderUniforms(scene),
        uTime: now.time,
        uAge: still ? 1000 : now.age,
        uDark: palette.dark ? 1 : 0,
        uCount: colors.length,
        uColors: Array.from({ length: 6 }, (_, i) => colors[i % colors.length] ?? [0, 0, 0]).flat(),
        uPointer: [now.x, now.y, now.near * pull],
        uTrail: list(spots, trailLength),
        uWaves: list(
          now.waves.map(({ x, y, age, size }) => [x, y, Math.max(age, 1e-3), size]),
          waveCount,
        ),
        uFinish: [look.brightness, look.grain, look.edgeFade, look.opacity],
        uIn: still || !look.entrance ? 1 : clamp(now.age / 0.9, 0, 1) ** 0.6,
        uSeed: look.seed,
        ...uniforms(look, scene, now),
      });
      surface.draw();
    },
    press(x, y, scene) {
      if (scene.settings.clickSplash)
        wave(across(x, scene), y / scene.height, scene.settings.splashSize);
      return false;
    },
    act(name, scene, at) {
      const { width, height, settings } = scene;
      if (name === "splash")
        wave(
          across(at?.x ?? width / 2, scene),
          (at?.y ?? height / 2) / height,
          settings.splashSize,
        );
    },
    save: () => structuredClone(moment),
    restore(saved) {
      moment = { ...moment, ...structuredClone(saved as FluidMoment) };
    },
    release: () => surface.release(),
  };
};
