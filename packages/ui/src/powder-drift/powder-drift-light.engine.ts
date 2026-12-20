// What the drawings that need the graphics card share: the light pass that finishes them, told in
// the specks' own props, and a state of their own that a download carries on from.
import type { BackgroundScene, CreatePainter } from "../../lib/background/background";
import { type LightFrame, type LightLook, lightPainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { PowderDriftLook } from "./styles";

/** The specks' settings with the names the light pass knows them by. */
export type LitLook = PowderDriftLook & LightLook;
type Scene = BackgroundScene<PowderDriftLook>;

const litLook = (look: PowderDriftLook): LitLook => ({
  ...look,
  followPointer: look.pointer !== "none",
  pointerPull: look.pointerStrength,
  clickEffect: look.clickBurst,
  entrance: look.intro !== "none",
});

export interface LitPart<M> {
  paint(frame: LightFrame<LitLook>, state: M): void;
  prepare?(scene: BackgroundScene<LitLook>, state: M): void;
  release(): void;
  /** A press, in box heights. True when it took hold of something. */
  press?(x: number, y: number, scene: Scene, state: M): boolean;
  letGo?(scene: Scene, state: M): void;
  act?(state: M, scene: Scene): void;
}

/** A painter with light whose state is `start()`: plain values and lists of numbers only. */
export const litPainter =
  <M extends object>(
    setUp: (gl: WebGL2RenderingContext) => LitPart<M> | undefined,
    start: () => M,
    options: Parameters<typeof lightPainter>[2] = {},
    more: (look: PowderDriftLook) => string[] = () => [],
  ): CreatePainter<PowderDriftLook> =>
  (canvas) => {
    const state = start();
    let part: LitPart<M> | undefined;
    const painter = lightPainter<LitLook>(
      canvas,
      (gl) => {
        const made = setUp(gl);
        part = made;
        return (
          made && {
            colors: (look) =>
              [look.color1, look.color2, look.color3, ...more(look)].map(tokenColor),
            paint: (frame) => made.paint(frame, state),
            prepare: (scene) => made.prepare?.(scene, state),
            release: made.release,
          }
        );
      },
      options as never,
    );
    if (!painter) return undefined;
    const lit = (scene: Scene) => ({ ...scene, settings: litLook(scene.settings) });
    const { detail } = painter;
    return {
      ...painter,
      colors: (look) => painter.colors(litLook(look)),
      detail: (look) => (typeof detail === "function" ? detail(litLook(look)) : 1),
      ready: async (look) => painter.ready?.(litLook(look)),
      prepare: (scene) => painter.prepare?.(lit(scene)),
      advance: (seconds, scene) => painter.advance(seconds, lit(scene)),
      draw: (scene) => painter.draw(lit(scene)),
      press(x, y, scene) {
        // Taking hold of something still sends the click's light out.
        const held = part?.press?.(x / scene.height, y / scene.height, scene, state) ?? false;
        return (painter.press?.(x, y, lit(scene)) ?? false) || held;
      },
      letGo: (scene) => part?.letGo?.(scene, state),
      act: (_name, scene) => part?.act?.(state, scene),
      save: () => structuredClone({ light: painter.save(), state }),
      restore(saved, scene) {
        const { light, state: own } = structuredClone(saved) as { light: unknown; state: M };
        Object.assign(state, own);
        painter.restore(light, lit(scene));
      },
    };
  };
