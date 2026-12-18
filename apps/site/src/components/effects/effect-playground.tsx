"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useMemo } from "react";
import { CodePanel } from "@/components/live-playground/code-panel";
import { CustomisePanel } from "@/components/live-playground/customise-panel";
import { PlaygroundStage } from "@/components/live-playground/playground-stage";
import { PlaygroundToolbar } from "@/components/live-playground/playground-toolbar";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useStageView } from "@/components/live-playground/use-stage-view";
import { reducedMotionLine } from "@/lib/effect-page";
import { effectHints, stageSamples, withStageSample } from "@/lib/effect-samples";
import { type CodeSource, playgroundCode, shareAddress } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { stageScopes } from "@/lib/live-playground/view";
import { effectSamples } from "./effect-samples";

export interface EffectPlaygroundProps {
  name: string;
  /** The address of the page it is on, such as `/backgrounds/pulli-field`. */
  path: string;
  /** The effect's `meta.controls`. */
  controls: readonly PlaygroundControl[];
  /** The effect's reduced-motion form, in one sentence. */
  reducedMotion: string;
  code: CodeSource;
  /** The address this build is served from, for the share comment. */
  siteUrl: string;
  themes: readonly { id: string; name: string }[];
}

const noSample: readonly PlaygroundControl[] = [];

/**
 * An effect's playground: the toolbar, the live preview on the dotted stage, the Customise panel
 * built from its controls, and the code with only the changed props. The settings live in the
 * query string. An effect with a choice of sample content, such as the marquee's Logos and
 * Images, has a switch for it on the stage; the code follows it.
 */
export function EffectPlayground({
  name,
  path,
  controls,
  reducedMotion,
  code,
  siteUrl,
  themes,
}: EffectPlaygroundProps) {
  const sample = stageSamples[name];
  const stage = useMemo(() => (sample ? [sample] : noSample), [sample]);
  const state = usePlaygroundState(controls, stage);
  const { view: shown, setView, replay, replayNow } = useStageView();
  const Sample = effectSamples[name];
  const scopes = stageScopes(shown);
  const content = sample ? state.applied[sample.prop] : undefined;

  return (
    <div
      data-testid="effect-playground"
      data-ready={state.ready ? "" : undefined}
      className="overflow-hidden rounded-card border border-border"
    >
      <PlaygroundToolbar view={shown} themes={themes} onViewChange={setView} onReplay={replayNow} />
      <div className="grid md:grid-cols-[minmax(0,1fr)_17rem]">
        <PlaygroundStage
          view={shown}
          replay={replay}
          className="min-w-0"
          corner={
            sample && sample.control === "select" ? (
              <SegmentedControl
                size="sm"
                aria-label={sample.label}
                data-testid="stage-sample"
                value={String(content ?? sample.default)}
                onValueChange={(next) => state.setValue(sample.prop, next)}
                options={sample.options.map((option) => ({
                  value: String(option.value),
                  label: option.label,
                }))}
              />
            ) : undefined
          }
        >
          {Sample ? Sample(state.applied) : null}
        </PlaygroundStage>
        <CustomisePanel
          controls={controls}
          values={state.values}
          onChange={state.setValue}
          onReset={state.reset}
          hints={effectHints(name, state.applied)}
          note={reducedMotionLine(reducedMotion)}
          swatchScope={{ ...scopes.theme, "data-mode": scopes.mode["data-mode"] }}
          className="border-border border-t md:border-t-0 md:border-s"
        />
      </div>
      <CodePanel
        code={playgroundCode(withStageSample(name, code, content), controls, state.applied)}
        shareAddress={shareAddress(siteUrl, path, state.query)}
      />
    </div>
  );
}
