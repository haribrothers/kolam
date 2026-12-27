"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Switch } from "@internal/ui/components/switch";
import { type ReactNode, useCallback, useEffect, useId, useState } from "react";
import { usePreviewSettings } from "@/components/components-docs/use-preview-settings";
import { useExpanded } from "@/components/playground-frame/expanded";
import { ExpandLink, PlaygroundFrame } from "@/components/playground-frame/playground-frame";
import { InlineRow, LookTiles, ThemeRow } from "@/components/playground-frame/style-controls";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { expandedHref, itemHref, keepForBack } from "@/lib/live-playground/expanded";
import {
  directionLabels,
  modeLabels,
  type PickedView,
  type PlaygroundDirection,
  type PlaygroundMode,
  type PlaygroundView,
  stageScopes,
} from "@/lib/live-playground/view";
import { ControlsPanel } from "./controls-panel";
import { PlaygroundStage, type PlaygroundStageProps } from "./playground-stage";
import type { PlaygroundState } from "./use-playground-state";

type RailTab = "props" | "style";

/** The Style tab: how the stage is shown, apart from the item's own settings. */
function StyleTab({
  view,
  themes,
  onChange,
}: {
  view: PlaygroundView;
  themes: readonly { id: string; name: string }[];
  onChange: (change: PickedView) => void;
}) {
  const modeLabel = useId();
  const directionLabel = useId();
  return (
    <div className="flex flex-col gap-4" data-testid="style-controls">
      <ThemeRow
        themes={themes}
        value={view.theme}
        // High contrast is a theme of its own, so it replaces the picked one.
        disabled={view.mode === "high-contrast"}
        onChange={(theme) => onChange({ theme })}
      />
      <LookTiles look={view.look} onChange={(look) => onChange({ look })} />
      <div className="flex flex-col gap-2 text-sm">
        <span id={modeLabel} className="text-foreground">
          Mode
        </span>
        <SegmentedControl
          size="sm"
          fullWidth
          // "High contrast" needs more room than a third of the rail.
          className="[&_[data-slot=segmented-control-option]]:flex-auto [&_[data-slot=segmented-control-option]]:px-2"
          aria-labelledby={modeLabel}
          value={view.mode}
          onValueChange={(mode) => onChange({ mode: mode as PlaygroundMode })}
          options={Object.entries(modeLabels).map(([value, label]) => ({ value, label }))}
        />
      </div>
      <InlineRow labelId={directionLabel} label="Direction">
        <SegmentedControl
          size="sm"
          fullWidth
          aria-labelledby={directionLabel}
          value={view.dir}
          onValueChange={(dir) => onChange({ dir: dir as PlaygroundDirection })}
          options={Object.entries(directionLabels).map(([value, label]) => ({ value, label }))}
        />
      </InlineRow>
      <Switch
        size="sm"
        label="Reduced motion"
        checked={view.reduced}
        onCheckedChange={(reduced) => onChange({ reduced })}
      />
    </div>
  );
}

export interface AnimationPlaygroundProps {
  /** The item's name, such as "Marquee": its region is "Marquee playground". */
  title: string;
  /** The address of the item's page, such as `/effects/marquee`. */
  path: string;
  /** `data-*` attributes of the region, such as its test id. */
  attributes?: Readonly<Record<`data-${string}`, string | undefined>>;
  state: PlaygroundState;
  controls: readonly PlaygroundControl[];
  themes: readonly { id: string; name: string }[];
  /** A choice of sample content, shown in the bar and kept in the state like a control. */
  sample?: PlaygroundControl;
  /** Lines under the controls, such as why a control is off. */
  hints?: readonly { id: string; text: ReactNode }[];
  /** The item's reduced-motion form, in one line: under the controls. */
  note?: ReactNode;
  /** The same line for the stage while "Reduced motion" is on; left out, it is `note`. */
  reducedLine?: ReactNode;
  /** The Code tab. */
  code: ReactNode;
  /** The live preview. */
  children: ReactNode;
  layout?: PlaygroundStageProps["layout"];
  /** A line between the bar and the stage, such as what this browser can't show. */
  notice?: ReactNode;
  /** More buttons for the bar, such as a background's Download; `off` while the code shows. */
  actions?: (off: boolean) => ReactNode;
  /** Called after any change and by Replay, for an item that plays again each time. */
  onPlay?: () => void;
}

/**
 * The playground of a preset, an effect, a background or an interaction, in the frame the
 * component pages use: Preview and Code tabs, the item's sample switch and Replay in the bar, and
 * a rail that opens on Props, the item's presets and controls, with the stage's theme, look, mode, direction
 * and motion on Style. The settings live in the query string. Expand opens the same playground on
 * a page of its own, which fills the window; Close there comes back with the same settings.
 */
export function AnimationPlayground({
  title,
  path,
  attributes,
  state,
  controls,
  themes,
  sample,
  hints,
  note,
  reducedLine = note,
  code,
  children,
  layout,
  notice,
  actions,
  onPlay,
}: AnimationPlaygroundProps) {
  const { settings, update } = usePreviewSettings();
  const expanded = useExpanded();
  const { query, ready } = state;
  useEffect(() => {
    if (expanded && ready) keepForBack(path, query);
  }, [expanded, ready, path, query]);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [railTab, setRailTab] = useState<RailTab>("props");
  const setRail = useCallback(
    (open: boolean) => update({ rail: open ? "open" : "closed" }),
    [update],
  );
  const { view } = state;
  const scopes = stageScopes(view);
  const swatchScope = { ...scopes.theme, "data-mode": scopes.mode["data-mode"] };

  return (
    <PlaygroundFrame<RailTab>
      label={`${title} playground`}
      expanded={expanded ? { title, closeHref: itemHref(path, query) } : undefined}
      attributes={{ ...attributes, "data-ready": state.ready ? "" : undefined }}
      view={tab}
      onViewChange={setTab}
      bar={
        sample?.control === "select" ? (
          <SegmentedControl
            size="sm"
            aria-label={sample.label}
            data-testid="stage-sample"
            value={String(state.applied[sample.prop] ?? sample.default)}
            onValueChange={(next) => state.setValue(sample.prop, next)}
            options={sample.options.map((option) => ({
              value: String(option.value),
              label: option.label,
            }))}
          />
        ) : null
      }
      actions={
        <div className="ms-auto flex items-center gap-2">
          {actions?.(tab === "code")}
          {expanded ? null : <ExpandLink href={expandedHref(path, query)} iconOnPhone />}
          <Button
            variant="outline"
            size="sm"
            disabled={tab === "code"}
            onClick={onPlay ?? state.replayNow}
          >
            Replay
          </Button>
        </div>
      }
      stage={({ fill }) => (
        <>
          {notice}
          <PlaygroundStage
            view={view}
            replay={state.replay}
            layout={layout}
            fill={fill}
            reducedLine={reducedLine}
          >
            {children}
          </PlaygroundStage>
        </>
      )}
      code={code}
      railTabs={[
        {
          value: "props",
          label: "Props",
          content: (
            <ControlsPanel
              controls={controls}
              values={state.values}
              presets={state.presets}
              preset={state.preset}
              onPresetChange={(name) => {
                state.choosePreset(name);
                onPlay?.();
              }}
              onChange={(prop, value) => {
                state.setValue(prop, value);
                onPlay?.();
              }}
              hints={hints}
              note={note}
              swatchScope={swatchScope}
            />
          ),
        },
        {
          value: "style",
          label: "Style",
          content: (
            <StyleTab
              view={view}
              themes={themes}
              onChange={(change) => {
                state.setView(change);
                onPlay?.();
              }}
            />
          ),
        },
      ]}
      railTab={railTab}
      onRailTabChange={setRailTab}
      railOpen={settings.rail === "open"}
      onRailOpenChange={setRail}
      onReset={() => {
        if (railTab === "props") state.resetValues();
        else state.resetView();
        onPlay?.();
      }}
    />
  );
}
