"use client";

import { useReducedMotion } from "@kolamui/motion";
import type { EffectPreset } from "@kolamui/schema";
import { useMemo } from "react";
import { BackgroundDownload } from "@/components/background-download/background-download";
import { AnimationPlayground } from "@/components/live-playground/animation-playground";
import { CodePanel } from "@/components/live-playground/code-panel";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useSetupPath } from "@/components/playground-frame/expanded";
import { reducedMotionLine } from "@/lib/effect-page";
import {
  edgeToEdge,
  effectHints,
  stageContent,
  stageSamples,
  withStageSample,
  withVariantContent,
} from "@/lib/effect-samples";
import { type CodeSource, playgroundCode, shareAddress } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { playgroundVariants, variantControls } from "@/lib/live-playground/variants";
import { effectSamples } from "./effect-samples";
import { useContrastHint } from "./use-contrast-hint";

export interface EffectPlaygroundProps {
  name: string;
  /** The effect's title, such as "Pulli Field". */
  title: string;
  /** The address of the page it is on, such as `/backgrounds/pulli-field`. */
  path: string;
  /** A background: it fills the stage from edge to edge. */
  background: boolean;
  /** The effect's `meta.controls`. */
  controls: readonly PlaygroundControl[];
  /** The effect's `meta.presets`, the first of them its defaults. */
  presets: readonly EffectPreset[];
  /** The effect's reduced-motion form, in one sentence. */
  reducedMotion: string;
  code: CodeSource;
  /** The address this build is served from, for the share comment. */
  siteUrl: string;
  themes: readonly { id: string; name: string }[];
}

const noSample: readonly PlaygroundControl[] = [];

/**
 * An effect's playground: the live preview, its presets and controls on the rail's Props tab, and
 * the code with only the changed props. A background fills the stage from edge to edge; anything else sits
 * in the middle of it. An effect with a choice of sample content, such as the marquee's Logos and
 * Images, has a switch for it in the bar, and the code follows it.
 */
export function EffectPlayground({
  name,
  title,
  path,
  background,
  controls,
  presets,
  reducedMotion,
  code,
  siteUrl,
  themes,
}: EffectPlaygroundProps) {
  const setupPath = useSetupPath(path);
  const sample = stageSamples[name];
  const stage = useMemo(() => (sample ? [sample] : noSample), [sample]);
  const variants = playgroundVariants[name];
  const state = usePlaygroundState({ controls, presets, variants, stage, themes });
  const shown = useMemo(
    () => variantControls(variants, controls, state.applied),
    [variants, controls, state.applied],
  );
  const reduced = useReducedMotion();
  const Sample = effectSamples[name];
  const faint = useContrastHint(name, state);
  const { sample: choice, content } = stageContent(name, state.applied);

  return (
    <AnimationPlayground
      title={title}
      path={path}
      attributes={{ "data-testid": "effect-playground" }}
      state={state}
      controls={shown}
      themes={themes}
      sample={choice}
      hints={[...effectHints(name, state.applied), ...faint]}
      note={reducedMotionLine(reducedMotion)}
      layout={
        background || edgeToEdge.has(name) || (name === "marquee" && state.applied.edges === "bend")
          ? "fill"
          : "centre"
      }
      actions={
        background
          ? (off) => (
              <BackgroundDownload
                name={name}
                settings={state.applied}
                reduced={reduced || state.view.reduced}
                disabled={off}
              />
            )
          : undefined
      }
      code={
        <CodePanel
          code={playgroundCode(
            withVariantContent(name, withStageSample(name, code, content), state.applied),
            shown,
            state.applied,
            state.base,
          )}
          shareAddress={shareAddress(siteUrl, setupPath, state.query)}
        />
      }
    >
      {Sample ? Sample(state.applied) : null}
    </AnimationPlayground>
  );
}
