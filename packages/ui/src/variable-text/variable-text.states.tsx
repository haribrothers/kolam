import { MotionConfig } from "@kolamui/motion";
import { VariableText } from ".";

/** The Variable text at rest, at its own width and filling its box. */
export function VariableTextStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">at rest</p>
          <VariableText as="h2" className="text-3xl text-foreground">
            Soft landing
          </VariableText>
        </section>
        <section className="flex flex-col gap-2 rounded-card border border-border p-4">
          <p className="caption text-muted-foreground">as wide as its box</p>
          <VariableText as="h2" fit className="text-foreground">
            Soft landing
          </VariableText>
        </section>
      </div>
    </MotionConfig>
  );
}
