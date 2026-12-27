// What the styles of the wash share: where the light or the hand is, the film grain, how strong the
// colours are, and how light on a dark ground becomes ink on a light one.
import {
  type BackgroundScene,
  type CreatePainter,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import {
  type LightMoment,
  lightFragment,
  lightPainter,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { ColourWashLook } from "./styles";

/**
 * `uOpen` runs from 0 to 1 as it comes in, and `uPen` is where the hand has got to and how much it is
 * there. `show(c, a)` writes a colour at an opacity: with its contrast, richness, strength and grain.
 */
const washFragment = `${lightFragment}${noiseKit}uniform float uOpen;
uniform vec3 uPen, uFilm;
uniform vec4 uTone;
float wide() { return uResolution.x / uResolution.y; }
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
void show(vec3 c, float a) {
  // Where there is no light there is nothing to bring nearer to the middle.
  vec3 mid = vec3(0.42) * smoothstep(0.0, 0.35, max(c.r, max(c.g, c.b)));
  c = max(mix(mid, c, uTone.y), 0.0);
  float l = dot(c, vec3(0.3, 0.6, 0.1));
  c = max(mix(vec3(l), c, uTone.z), 0.0);
  ivec2 at1 = ivec2(gl_FragCoord.xy / max(1.0, uFilm.y * uPx));
  float g = (rnd(ivec3(at1, int(uFilm.z))) + rnd(ivec3(at1, int(uFilm.z) + 77)) - 1.0) * uFilm.x;
  c = clamp(c + g * 0.42 * (0.12 + sqrt(clamp(l, 0.0, 1.0)) * 0.75), 0.0, 1.0);
  a *= uTone.x;
  o = vec4(c, 1) * a;
}
`;

/** Seconds it takes to come in. */
const opens = 1.8;

/** Where the hand has got to, in box heights, and anything else a style keeps. */
export interface WashMoment {
  x: number;
  y: number;
  near: number;
}

export type WashStep<M> = (
  moment: M,
  scene: BackgroundScene<ColourWashLook>,
  seconds: number,
  now: LightMoment,
) => void;

/** Draws one style. `start` is what it keeps from frame to frame and `step` moves that on. */
export const washPainter =
  <M extends WashMoment>(
    fragment: string,
    {
      uniforms,
      start,
      step,
      splash,
      wave = 3,
      own = ["grain", "glow"],
    }: {
      uniforms(
        look: ColourWashLook,
        moment: M,
        scene: BackgroundScene<ColourWashLook>,
        now: LightMoment,
      ): Record<string, number | number[]>;
      start(scene: BackgroundScene<ColourWashLook>): M;
      step?: WashStep<M>;
      splash?(moment: M, x: number, y: number, scene: BackgroundScene<ColourWashLook>): void;
      wave?: number;
      own?: readonly ("grain" | "glow")[];
    },
  ): CreatePainter<ColourWashLook> =>
  (canvas) => {
    let moment: M | undefined;
    let time = 20;
    const painter = lightPainter<ColourWashLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(gl, washFragment + fragment);
        if (!program) return undefined;
        return {
          colors: (look) => [
            ...[look.color1, look.color2, look.color3, look.color4, look.color5]
              .filter((color) => color !== "transparent")
              .map(tokenColor),
            ...(look.style === "blinds" ? [tokenColor(look.lightColor)] : []),
            ...(look.style === "pools" ? [tokenColor(look.pointerColor)] : []),
          ],
          paint({ now, scene, use, cover, sheet }) {
            const { settings: look, still, palette } = scene;
            const at = still ? start(scene) : (moment ?? start(scene));
            const extra = look.style === "flow" ? 0 : 1;
            use(program, {
              uCount: Math.max(1, palette.colors.length - extra),
              uPen: [at.x, at.y, still ? 0 : at.near * look.pointerPull],
              uOpen: still || !look.entrance ? 1 : smooth(now.age / opens),
              uTone: [look.strength, look.contrast, look.saturation, 0],
              uFilm: [
                look.grain,
                look.grainSize,
                still || !look.grainMoves ? 1 : Math.floor(now.age * 14) % 997,
              ],
              ...uniforms(look, at, scene, now),
            });
            cover(sheet);
          },
          release: program.release,
        };
      },
      { wave, own },
    );
    if (!painter) return undefined;
    return {
      ...painter,
      advance(seconds, scene) {
        painter.advance(seconds, scene);
        const { settings: look, pointer, height } = scene;
        moment ??= start(scene);
        time += seconds * look.speed;
        const here = look.followPointer && pointer.inside;
        if (here) {
          const follow =
            moment.near < 0.02 && look.style !== "blinds"
              ? 1
              : 1 - Math.exp(-seconds * (1.5 + 16 * look.catchUp ** 2 + 4 * look.catchUp));
          moment.x += (pointer.x / height - moment.x) * follow;
          moment.y += (pointer.y / height - moment.y) * follow;
        }
        moment.near += ((here ? 1 : 0) - moment.near) * (1 - Math.exp(-seconds * 5));
        step?.(moment, scene, seconds, { ...(painter.save() as LightMoment), time });
      },
      press(x, y, scene) {
        if (scene.settings.clickEffect && moment)
          splash?.(moment, x / scene.height, y / scene.height, scene);
        return painter.press?.(x, y, scene) ?? false;
      },
      save: () => ({ base: painter.save(), time, moment: structuredClone(moment) }),
      restore(saved, scene) {
        const kept = saved as { base: unknown; time: number; moment?: M };
        painter.restore(kept.base, scene);
        time = kept.time;
        moment = structuredClone(kept.moment);
      },
    };
  };
