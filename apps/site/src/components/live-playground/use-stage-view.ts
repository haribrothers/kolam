"use client";

import { useCallback, useState } from "react";
import { useDarkMode } from "@/components/site/theme";
import { defaultView, type PlaygroundView } from "@/lib/live-playground/view";

export interface StageView {
  /** How the stage is shown now. */
  view: PlaygroundView;
  /** Takes a change from the toolbar. */
  setView: (view: PlaygroundView) => void;
  /** Changes each time the preview should play again from the start. */
  replay: number;
  /** Plays the preview again from the start. */
  replayNow: () => void;
}

/**
 * The toolbar's settings for a stage, and its Replay count. Until the reader picks a mode, the
 * stage follows the site's light or dark mode.
 */
export function useStageView(): StageView {
  const dark = useDarkMode();
  const [view, setViewState] = useState<PlaygroundView>(() => defaultView(false));
  const [modePicked, setModePicked] = useState(false);
  const [replay, setReplay] = useState(0);
  const shown: PlaygroundView = modePicked ? view : { ...view, mode: dark ? "dark" : "light" };
  const setView = (next: PlaygroundView) => {
    if (next.mode !== shown.mode) setModePicked(true);
    setViewState(next);
  };
  const replayNow = useCallback(() => setReplay((count) => count + 1), []);
  return { view: shown, setView, replay, replayNow };
}
