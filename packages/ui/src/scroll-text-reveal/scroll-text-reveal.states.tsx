import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { ScrollTextReveal } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Scroll text reveal fully read: plain, with markup inside, and right to left. */
export function ScrollTextRevealStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-3 gap-4">
        <Panel label="paragraph">
          <ScrollTextReveal className="font-medium text-lg">
            Every colour was chosen once, with care.
          </ScrollTextReveal>
        </Panel>
        <Panel label="with markup">
          <ScrollTextReveal className="text-lg">
            Every <strong>colour</strong> was chosen <em>once</em>, with care.
          </ScrollTextReveal>
        </Panel>
        <Panel label="right to left">
          <div dir="rtl" lang="ar">
            <ScrollTextReveal className="font-medium text-lg">
              كل لون اختير مرة واحدة بعناية
            </ScrollTextReveal>
          </div>
        </Panel>
      </div>
    </MotionConfig>
  );
}
