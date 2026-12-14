"use client";

import { Toast } from "@internal/ui/components/toast";
import {
  Motion,
  type MotionEase,
  MotionList,
  type MotionPreset,
  type MotionSide,
} from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { useEffect, useRef, useState } from "react";
import { Loop } from "@/components/docs/motion-tiles";
import { CodePanel } from "@/components/live-playground/code-panel";
import { CustomisePanel } from "@/components/live-playground/customise-panel";
import { PlaygroundStage } from "@/components/live-playground/playground-stage";
import { PlaygroundToolbar } from "@/components/live-playground/playground-toolbar";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useStageView } from "@/components/live-playground/use-stage-view";
import { shareAddress } from "@/lib/live-playground/code";
import type { ControlValues } from "@/lib/live-playground/controls";
import { durationMs } from "@/lib/motion-gallery";
import {
  loopNote,
  type PresetPageData,
  presetCss,
  presetHref,
  presetJsx,
  sampleRows,
  sampleToast,
  springHint,
  stageCaption,
} from "@/lib/preset-page";
import "@kolamui/motion/styles.css";

/** How long an exit leaves the toast gone before it shows again. */
const exitPause = durationMs(tokens, "duration-tick");

function Row({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-border bg-surface px-3 py-2 text-foreground text-sm">
      <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
      {label}
    </div>
  );
}

/**
 * What the preset plays on, with these values: the sample toast, the five rows of a list preset
 * or the kolam logo line. The stage mounts it afresh for each play, so the toast never stacks.
 * After an exit, `resting` shows the toast again, still.
 */
function Subject({
  page,
  values,
  resting,
  onExitEnd,
}: {
  page: PresetPageData;
  values: ControlValues;
  resting: boolean;
  onExitEnd: () => void;
}) {
  const { code } = page;
  const side = code.side ? (String(values[code.side]) as MotionSide) : undefined;
  const delay = Number(values.delay ?? 0);
  const timing = {
    preset: page.name as MotionPreset,
    // A spring sets its own timing.
    ...(page.spring
      ? {}
      : { duration: Number(values.duration), ease: String(values.ease) as MotionEase }),
    ...(delay > 0 ? { delay } : {}),
    ...(code.side && side ? { [code.side]: side } : {}),
    "data-testid": "playground-subject",
    "data-playing": "",
  };
  const toast = (className?: string) => (
    <Toast title={sampleToast.title} description={sampleToast.description} className={className} />
  );

  if (page.subject === "list") {
    return (
      <MotionList
        {...timing}
        stagger={values.stagger === undefined ? "fast" : Number(values.stagger)}
        className="flex w-72 max-w-full flex-col gap-2"
      >
        {sampleRows.map((label) => (
          <Row key={label} label={label} />
        ))}
      </MotionList>
    );
  }
  if (page.subject === "logo") {
    return (
      <Motion {...timing} className="[&_svg]:size-40">
        <Loop />
      </Motion>
    );
  }
  if (resting) {
    return (
      <div data-testid="playground-subject" className="w-90 max-w-full">
        {toast()}
      </div>
    );
  }
  if (page.name === "flip") {
    return (
      <Motion {...timing} className="w-90 max-w-full">
        {toast()}
        <Toast title="kolam-turmeric" description="Live on your site since today." />
      </Motion>
    );
  }
  // highlight flashes the background behind the toast, so the toast lets it show through.
  const highlight = page.name === "highlight";
  return (
    <Motion
      {...timing}
      className={`block w-90 max-w-full rounded-overlay ${highlight ? "bg-popover" : ""}`}
      onAnimationEnd={(event) => {
        if (page.exit && event.target === event.currentTarget) onExitEnd();
      }}
    >
      {toast(highlight ? "bg-transparent" : undefined)}
    </Motion>
  );
}

export interface PresetPlaygroundProps {
  page: PresetPageData;
  /** The address this build is served from, for the share comment. */
  siteUrl: string;
  themes: readonly { id: string; name: string }[];
}

/**
 * A preset's playground: the toolbar, the preset playing on the dotted stage, the Customise panel
 * (Duration, the Easing cards, Delay, and From, To or Stagger where the preset has them), and the
 * JSX and CSS with only the changed values. Every change plays the preset again, once; the
 * settings live in the query string.
 */
export function PresetPlayground({ page, siteUrl, themes }: PresetPlaygroundProps) {
  const state = usePlaygroundState(page.controls);
  const { view, setView, replay, replayNow } = useStageView();
  const [resting, setResting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const play = () => {
    clearTimeout(timer.current);
    setResting(false);
    replayNow();
  };
  // Once the query string is read, the preset plays with the settings it gave.
  useEffect(() => {
    if (state.ready) replayNow();
  }, [state.ready, replayNow]);

  // An exit plays the toast leaving, then shows it again a moment later.
  const onExitEnd = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResting(true), exitPause);
  };

  const hints = [
    ...(page.spring ? [{ id: "spring-hint", text: springHint }] : []),
    ...(page.loops ? [{ id: "loop-note", text: loopNote }] : []),
  ];

  return (
    <div
      data-testid="preset-playground"
      data-ready={state.ready ? "" : undefined}
      className="overflow-hidden rounded-card border border-border"
    >
      <PlaygroundToolbar
        view={view}
        themes={themes}
        onViewChange={(next) => {
          setView(next);
          play();
        }}
        onReplay={play}
      />
      <div className="grid md:grid-cols-[minmax(0,1fr)_17rem]">
        <PlaygroundStage view={view} replay={replay} className="min-w-0">
          <div className="flex w-full flex-col items-center gap-5">
            <Subject page={page} values={state.applied} resting={resting} onExitEnd={onExitEnd} />
            <p
              className="rounded-badge border border-border bg-surface px-2 py-0.5 font-mono text-muted-foreground text-xs"
              data-testid="stage-caption"
            >
              {stageCaption(page.code, state.applied)}
            </p>
          </div>
        </PlaygroundStage>
        <CustomisePanel
          controls={page.controls}
          values={state.values}
          onChange={(prop, value) => {
            state.setValue(prop, value);
            play();
          }}
          onReset={() => {
            state.reset();
            play();
          }}
          hints={hints}
          note={page.reducedLine}
          className="border-border border-t md:border-t-0 md:border-s"
        />
      </div>
      <CodePanel
        code={[
          { code: presetJsx(page.code, state.applied), language: "tsx" },
          { code: presetCss(page.code, state.applied), language: "css" },
        ]}
        shareAddress={shareAddress(siteUrl, presetHref(page.name), state.query)}
        written="values"
      />
    </div>
  );
}
