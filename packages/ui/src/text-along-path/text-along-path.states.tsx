import { MotionConfig } from "@kolamui/motion";
import { TextAlongPath } from ".";

const box = "max-w-56 font-medium text-foreground text-sm";

/** The Text along path at rest: each kolam curve, on a band, and on a path of its own. */
export function TextAlongPathStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-3 gap-6">
        <TextAlongPath text="One line around every dot" className={box} />
        <TextAlongPath text="Petal by petal · " path="lotus" repeat className={box} />
        <TextAlongPath text="Out and back again · " path="wave" repeat band className={box} />
        <TextAlongPath
          text="Over the hill and home"
          path="M4 40Q40 -8 76 40"
          band
          bandColor="accent"
          className={box}
        />
      </div>
    </MotionConfig>
  );
}
