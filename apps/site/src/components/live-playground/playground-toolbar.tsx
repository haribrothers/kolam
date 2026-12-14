"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Switch } from "@internal/ui/components/switch";
import {
  directionLabels,
  modeLabels,
  type PlaygroundDirection,
  type PlaygroundMode,
  type PlaygroundView,
} from "@/lib/live-playground/view";

export interface PlaygroundToolbarProps {
  view: PlaygroundView;
  onViewChange: (view: PlaygroundView) => void;
  /** The themes the Theme select offers, such as the free built-in ones. */
  themes: readonly { id: string; name: string }[];
  /** Plays the preview again from the start. */
  onReplay: () => void;
}

/**
 * The bar above a playground's stage: Theme, Light / Dark / High contrast, LTR / RTL, a
 * "Reduced motion" switch and Replay. Each changes only the stage.
 */
export function PlaygroundToolbar({
  view,
  onViewChange,
  themes,
  onReplay,
}: PlaygroundToolbarProps) {
  const set = (next: Partial<PlaygroundView>) => onViewChange({ ...view, ...next });
  return (
    <div
      data-testid="playground-toolbar"
      className="flex flex-wrap items-center gap-2 border-border border-b p-2"
    >
      <Select
        size="sm"
        aria-label="Theme"
        value={view.theme}
        onValueChange={(theme) => set({ theme })}
        // High contrast is a theme of its own, so it replaces the picked one.
        disabled={view.mode === "high-contrast"}
        className="w-32"
      >
        {themes.map((theme) => (
          <SelectItem key={theme.id} value={theme.id}>
            {theme.name}
          </SelectItem>
        ))}
      </Select>
      <SegmentedControl
        size="sm"
        aria-label="Mode"
        value={view.mode}
        onValueChange={(mode) => set({ mode: mode as PlaygroundMode })}
        options={Object.entries(modeLabels).map(([value, label]) => ({ value, label }))}
      />
      <SegmentedControl
        size="sm"
        aria-label="Direction"
        value={view.dir}
        onValueChange={(dir) => set({ dir: dir as PlaygroundDirection })}
        options={Object.entries(directionLabels).map(([value, label]) => ({ value, label }))}
      />
      <Switch
        size="sm"
        label="Reduced motion"
        checked={view.reduced}
        onCheckedChange={(reduced) => set({ reduced })}
        className="px-1"
      />
      <Button variant="outline" size="sm" onClick={onReplay} className="ms-auto">
        Replay
      </Button>
    </div>
  );
}
