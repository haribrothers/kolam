import { MotionConfig } from "@kolamui/motion";
import { LayeredText } from ".";

const word = "font-bold text-6xl text-foreground tracking-tight";

/** The Layered text at rest: its own six layers, few and wide apart, and deep in the accent. */
export function LayeredTextStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="flex max-w-4xl flex-wrap items-center gap-12 p-4">
        <LayeredText className={word}>Kolam</LayeredText>
        <LayeredText preset="paper-stack" className={word}>
          Paper
        </LayeredText>
        <LayeredText preset="deep-relief" className={word}>
          Relief
        </LayeredText>
      </div>
    </MotionConfig>
  );
}
