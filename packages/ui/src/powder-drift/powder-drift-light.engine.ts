// What the drawings that need the graphics card share: the light pass that finishes them, told in
// the specks' own props, and a state of their own that a download carries on from.
import type { CreatePainter } from "../../lib/background/background";
import { type LightLook, type StatePart, statePainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { PowderDriftLook } from "./styles";

/** The specks' settings with the names the light pass knows them by. */
export type LitLook = PowderDriftLook & LightLook;

/** A painter with light whose state is `start()`: plain values and lists of numbers only. */
export const litPainter = <M extends object>(
  setUp: (gl: WebGL2RenderingContext) => StatePart<LitLook, PowderDriftLook, M> | undefined,
  start: () => M,
  options: Parameters<typeof statePainter>[4] = {},
  more: (look: PowderDriftLook) => string[] = () => [],
): CreatePainter<PowderDriftLook> =>
  statePainter(
    (look: PowderDriftLook): LitLook => ({
      ...look,
      followPointer: look.pointer !== "none",
      pointerPull: look.pointerStrength,
      clickEffect: look.clickBurst,
      entrance: look.intro !== "none",
    }),
    (look) => [look.color1, look.color2, look.color3, ...more(look)].map(tokenColor),
    setUp,
    start,
    options,
  );
