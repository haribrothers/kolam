"use client";

import { useState } from "react";
import { CodePanel } from "@/components/live-playground/code-panel";
import { CustomisePanel } from "@/components/live-playground/customise-panel";
import { PlaygroundStage } from "@/components/live-playground/playground-stage";
import { PlaygroundToolbar } from "@/components/live-playground/playground-toolbar";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useDarkMode } from "@/components/site/theme";
import { reducedMotionLine } from "@/lib/effect-page";
import { type CodeSource, playgroundCode, shareAddress } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { defaultView, type PlaygroundView, stageScopes } from "@/lib/live-playground/view";
import { effectSamples } from "./effect-samples";

export interface EffectPlaygroundProps {
  name: string;
  /** The effect's `meta.controls`. */
  controls: readonly PlaygroundControl[];
  /** The effect's reduced-motion form, in one sentence. */
  reducedMotion: string;
  code: CodeSource;
  /** The address this build is served from, for the share comment. */
  siteUrl: string;
  themes: readonly { id: string; name: string }[];
}

/**
 * An effect's playground: the toolbar, the live preview on the dotted stage, the Customise panel
 * built from its controls, and the code with only the changed props. The settings live in the
 * query string.
 */
export function EffectPlayground({
  name,
  controls,
  reducedMotion,
  code,
  siteUrl,
  themes,
}: EffectPlaygroundProps) {
  const state = usePlaygroundState(controls);
  const dark = useDarkMode();
  const [view, setView] = useState<PlaygroundView>(() => defaultView(false));
  // Until the reader picks a mode, the stage follows the site's.
  const [modePicked, setModePicked] = useState(false);
  const [replay, setReplay] = useState(0);
  const shown = modePicked
    ? view
    : { ...view, mode: dark ? ("dark" as const) : ("light" as const) };
  const Sample = effectSamples[name];
  const scopes = stageScopes(shown);

  return (
    <div
      data-testid="effect-playground"
      data-ready={state.ready ? "" : undefined}
      className="overflow-hidden rounded-card border border-border"
    >
      <PlaygroundToolbar
        view={shown}
        themes={themes}
        onViewChange={(next) => {
          if (next.mode !== shown.mode) setModePicked(true);
          setView(next);
        }}
        onReplay={() => setReplay((count) => count + 1)}
      />
      <div className="grid md:grid-cols-[minmax(0,1fr)_17rem]">
        <PlaygroundStage view={shown} replay={replay} className="min-w-0">
          {Sample ? Sample(state.applied) : null}
        </PlaygroundStage>
        <CustomisePanel
          controls={controls}
          values={state.values}
          onChange={state.setValue}
          onReset={state.reset}
          note={reducedMotionLine(reducedMotion)}
          swatchScope={{ ...scopes.theme, "data-mode": scopes.mode["data-mode"] }}
          className="border-border border-t md:border-t-0 md:border-s"
        />
      </div>
      <CodePanel
        code={playgroundCode(code, controls, state.applied)}
        shareAddress={shareAddress(siteUrl, `/effects/${name}`, state.query)}
      />
    </div>
  );
}
