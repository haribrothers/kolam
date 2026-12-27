import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { FlapBoard } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Flap board at rest on its first word: letters, figures and a word shorter than the board. */
export function FlapBoardStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="letters">
          <FlapBoard
            words={["MADURAI", "KOCHI"]}
            className="font-semibold text-3xl text-foreground"
          />
        </Panel>
        <Panel label="figures">
          <FlapBoard
            words={["09:41", "10:12"]}
            className="font-semibold text-3xl text-foreground"
          />
        </Panel>
        <Panel label="shorter than the board">
          <FlapBoard words={["GOA", "MYSORE"]} className="font-semibold text-foreground text-xl" />
        </Panel>
      </div>
    </MotionConfig>
  );
}
