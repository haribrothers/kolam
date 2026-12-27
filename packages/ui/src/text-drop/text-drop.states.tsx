import { MotionConfig } from "@kolamui/motion";
import { TextDrop } from ".";

/** The Text drop at rest: a headline, and a word in Tamil. */
export function TextDropStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">at rest</p>
          <TextDrop as="h2" text="Launch day" className="font-bold text-3xl text-foreground" />
        </section>
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">Tamil</p>
          <TextDrop
            as="h2"
            lang="ta"
            text="வெளியீடு"
            className="font-bold text-3xl text-foreground"
          />
        </section>
      </div>
    </MotionConfig>
  );
}
