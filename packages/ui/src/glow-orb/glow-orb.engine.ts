// What the orb's styles share: the place and size of the orb, its moods, the rhythm it keeps when
// nothing tells it how loud the voice is, and how light on a dark ground becomes ink on a light one.
import {
  type BackgroundScene,
  type CreatePainter,
  type Rgb,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import {
  type LightFrame,
  type LightMoment,
  lightFragment,
  lightKit,
  lightPainter,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { GlowOrbLook } from "./styles";

/**
 * For both of a style's shaders. Places are in radii of the orb from its middle, y up. `uMood` is
 * how much it rests, listens, thinks and speaks; `uTurn` is an angle that runs on faster while it
 * thinks; `uOpen` runs from 0 to 1 as it comes in, and `uOrb` is its radius in box heights.
 */
const shared = `${noiseKit}uniform vec4 uMood;
uniform float uLevel, uTurn, uOpen, uOrb;
float wide() { return uResolution.x / uResolution.y; }
vec2 ball(vec2 p) { return vec2(p.x - 0.5 * wide(), 0.5 - p.y) / uOrb; }
vec2 hand() { return ball(uPointer.xy); }
// One pixel, in radii.
float dot1() { return 1.0 / (uResolution.y * uOrb); }
mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
`;

/** `lit(light, hot)` writes coloured light with white-hot light over it, or ink of it. */
const orbFragment = `${lightFragment}${shared}
void lit(vec3 c, float hot) {
  float m = max(c.r, max(c.g, c.b));
  if (uDark > 0.5) o = vec4(c + hot, 1);
  else {
    float a = 1.0 - exp(-2.2 * m - 2.0 * hot);
    o = vec4(mix(c / max(m, 1e-4), c / max(m, 1e-4) * 0.25, clamp(hot * 0.8, 0.0, 1.0)) * a, a);
  }
}
`;

/** Seconds it takes to come in. */
const opens = 1.5;

interface Mood {
  weights: number[];
  level: number;
  turn: number;
  /** How far thinking has turned the rings, in radians. */
  roll: number;
  /** Seconds it has moved, running faster while it thinks. */
  beat: number;
  /** Where the light on the ring is, in radians. */
  arc: number;
  /** How far the pointer has swung that light from its way. */
  swing: number;
}

const states = ["idle", "listening", "thinking", "speaking"] as const;
const only = ({ state }: GlowOrbLook) => states.map((one) => (one === state ? 1 : 0));

/** How loud the voice is: what the app says, or a rhythm like speech. */
const loud = ({ level, sensitivity }: GlowOrbLook, time: number) =>
  Math.min(
    1.5,
    sensitivity *
      (level >= 0
        ? level
        : 0.5 +
          0.28 * Math.sin(time * 2.3) +
          0.22 * Math.sin(time * 5.1 + 1) * Math.sin(time * 0.9)),
  );

/** Turns a colour round the colour wheel and makes it richer or greyer. */
const tinted = ([r, g, b]: Rgb, { hueShift, saturation }: GlowOrbLook) => {
  const turn = (hueShift * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn) / Math.sqrt(3)];
  const grey = (r + g + b) / 3;
  const luma = 0.3 * r + 0.6 * g + 0.1 * b;
  return [
    [r, g, b],
    [g, b, r],
    [b, r, g],
  ].map(([one = 0, next = 0, last = 0]) => {
    const turned = grey + (one - grey) * cos + (last - next) * sin;
    return Math.min(1, Math.max(0, (luma + (turned - luma) * saturation) / 255));
  });
};

/** Draws one style. With `vertex` it also draws `specks` points that shader places. */
export const orbPainter =
  (
    fragment: string,
    uniforms: (
      look: GlowOrbLook,
      mood: Mood,
      now: LightMoment,
      scene: BackgroundScene<GlowOrbLook>,
    ) => Record<string, number | number[]>,
    {
      vertex,
      speck = "",
      specks = () => 0,
      wave = 3,
      floor = 0,
    }: {
      vertex?: string;
      speck?: string;
      /** How many, for a look and the orb's radius in px. */
      specks?: (look: GlowOrbLook, radius: number) => number;
      wave?: number;
      floor?: number;
    } = {},
  ): CreatePainter<GlowOrbLook> =>
  (canvas) => {
    let mood: Mood | undefined;
    const start = (look: GlowOrbLook): Mood => ({
      weights: only(look),
      level: look.level < 0 ? Math.min(1.5, 0.6 * look.sensitivity) : loud(look, 0),
      // So a still frame shows that it thinks.
      turn: look.state === "thinking" ? 5 : 0.6,
      roll: look.state === "thinking" ? 0.53 : 0,
      beat: 20,
      arc: 0.9,
      swing: 0,
    });
    const paint = (
      { scene, now, use, cover, sheet, gl, eased }: LightFrame<GlowOrbLook>,
      one: NonNullable<ReturnType<typeof shaderProgram>>,
      dust: ReturnType<typeof shaderProgram>,
    ) => {
      const { settings: look, still, width, height, palette } = scene;
      const at = still ? start(look) : (mood ?? start(look));
      const colors = palette.colors.map((color) => tinted(color, look));
      const values = {
        uColors: Array.from({ length: 6 }, (_, i) => colors[Math.min(i, 2)] ?? [0, 0, 0]).flat(),
        uMood: at.weights,
        uLevel: at.level,
        uTurn: at.turn,
        uOpen: still || !look.entrance ? 1 : smooth(now.age / opens),
        uOrb: (0.5 * look.size * Math.min(width, height)) / height,
        ...uniforms(look, at, now, scene),
      };
      use(one, values);
      cover(sheet);
      if (!dust) return;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      use(dust, values);
      gl.drawArrays(
        gl.POINTS,
        0,
        Math.round(specks(look, 0.5 * look.size * Math.min(width, height)) / (1 + eased * 0.4)),
      );
    };
    const painter = lightPainter<GlowOrbLook>(
      canvas,
      (gl) => {
        const one = shaderProgram(gl, orbFragment + fragment);
        const dust = vertex
          ? shaderProgram(gl, orbFragment + speck, lightKit + shared + vertex)
          : undefined;
        if (!one || (vertex && !dust)) return undefined;
        return {
          colors: (look) => [look.color, look.color2, look.color3].map(tokenColor),
          paint: (frame) => paint(frame, one, dust),
          release() {
            one.release();
            dust?.release();
          },
        };
      },
      { wave, floor },
    );
    if (!painter) return undefined;
    return {
      ...painter,
      advance(seconds, scene: BackgroundScene<GlowOrbLook>) {
        const { settings: look, pointer, width, height } = scene;
        mood ??= start(look);
        painter.advance(seconds, scene);
        const ease = (rate: number) => 1 - Math.exp(-seconds * rate);
        const aim = only(look);
        mood.weights = mood.weights.map((one, i) => one + ((aim[i] ?? 0) - one) * ease(3.2));
        mood.level += (loud(look, mood.beat) - mood.level) * ease(9);
        const thinks = mood.weights[2] ?? 0;
        const step = seconds * look.speed;
        mood.beat += step * (1 + 1.6 * thinks);
        mood.turn += step * (0.25 + 1.5 * thinks);
        // Only thinking turns the rings. After it they settle at the nearest half turn, so that their
        // bright sides are at the left and the right again.
        const level = Math.round(mood.roll / Math.PI) * Math.PI;
        mood.roll += step * 0.21 * thinks + (level - mood.roll) * ease(1.6) * (1 - thinks);
        mood.arc += step * (0.7 + 4 * thinks);
        // The light swings to the pointer, and goes back to its way round when the pointer leaves.
        const called = look.turnOnHover && look.followPointer && pointer.inside && thinks < 0.5;
        // Its head runs a little past the pointer, so that its brightest part is there.
        const to = called
          ? Math.atan2(height / 2 - pointer.y, pointer.x - width / 2) + 0.55
          : mood.arc;
        const off = to - mood.arc - mood.swing;
        mood.swing +=
          Math.atan2(Math.sin(off), Math.cos(off)) *
          ease(called ? 5 : 1.6) *
          (called ? Math.min(1, look.pointerPull) : 1);
      },
      save: () => ({ base: painter.save(), mood: mood && { ...mood } }),
      restore(saved, scene) {
        const { base, mood: kept } = saved as { base: unknown; mood?: Mood };
        painter.restore(base, scene);
        mood = kept && { ...kept };
      },
    };
  };

export const radians = (degrees: number) => (degrees * Math.PI) / 180;
