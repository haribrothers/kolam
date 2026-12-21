"use client";

import { MotionConfig } from "@kolamui/motion";
import { type ReactNode, useEffect, useRef } from "react";
import { RangoliBloom, type RangoliBloomHandle, type RangoliBloomProps } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** A rangoli shown finished, as it rests after a bloom. */
function Bloomed(props: RangoliBloomProps) {
  const bloom = useRef<RangoliBloomHandle>(null);
  useEffect(() => bloom.current?.bloom(), []);
  return (
    <MotionConfig reducedMotion="always">
      <RangoliBloom {...props} ref={bloom} className="h-64 w-full" />
    </MotionConfig>
  );
}

/** The rangoli finished, at its defaults, small and large, and in each colour set. */
export function RangoliBloomStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="3 rings of 8 petals">
        <Bloomed />
      </Panel>
      <Panel label="4 rings of 12, large, marigold">
        <Bloomed preset="grand-welcome" />
      </Panel>
      <Panel label="2 rings of 6, small, chalk">
        <Bloomed preset="doorstep" />
      </Panel>
      <Panel label="3 rings of 10, peacock">
        <Bloomed preset="lotus-gate" />
      </Panel>
    </div>
  );
}
