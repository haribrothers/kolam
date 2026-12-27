import { MotionConfig } from "@kolamui/motion";
import { TextTrace } from ".";

/** The Text trace's final frame: the letters filled, as a headline and in Tamil. */
export function TextTraceStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">drawn and filled</p>
          <TextTrace as="h2" text="Drawn by hand" className="font-bold text-3xl text-foreground" />
        </section>
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">Tamil</p>
          <TextTrace
            as="h2"
            lang="ta"
            text="கைவரைந்தது"
            className="font-bold text-3xl text-foreground"
          />
        </section>
      </div>
    </MotionConfig>
  );
}
