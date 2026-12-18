"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDarkMode } from "@/components/site/theme";
import type { PreviewLook } from "@/lib/components/preview-settings";
import {
  type ControlValue,
  type ControlValues,
  defaultValues,
  isValidValue,
  type PlaygroundControl,
  queryFor,
  valuesFromQuery,
} from "@/lib/live-playground/controls";
import {
  defaultView,
  type PickedView,
  type PlaygroundView,
  viewFromQuery,
  viewParams,
  viewQuery,
} from "@/lib/live-playground/view";

export interface PlaygroundState {
  /** What each control shows, as the reader set it. */
  values: ControlValues;
  /** What the preview and the code use: `values`, with any value the control can't take at its default. */
  applied: ControlValues;
  /** How the stage is shown: theme, look, mode, direction and reduced motion. */
  view: PlaygroundView;
  /** The query string of the current setup: only what was changed. */
  query: string;
  setValue: (prop: string, value: ControlValue) => void;
  setView: (change: PickedView) => void;
  /** Every control back to its default; the stage's own settings stay. */
  resetValues: () => void;
  /** The stage's theme, look, mode, direction and motion back to theirs. */
  resetView: () => void;
  /** True once the query string has been read, so the page answers input. */
  ready: boolean;
  /** Changes each time the preview should play again from the start. */
  replay: number;
  /** Plays the preview again from the start. */
  replayNow: () => void;
}

export interface PlaygroundStateOptions {
  /** The item's controls. */
  controls: readonly PlaygroundControl[];
  /** Settings of the stage itself, such as its sample content: Reset leaves them as they are. */
  stage?: readonly PlaygroundControl[];
  /** The themes the Style tab offers; a query string can pick only one of them. */
  themes: readonly { id: string }[];
  /** The look the stage starts in, such as Glass for an effect that only glass shows. */
  look?: PreviewLook;
}

/** Writes the setup into the address bar. */
function writeQuery(query: string) {
  const { pathname, search, hash } = window.location;
  const next = `${pathname}${query ? `?${query}` : ""}${hash}`;
  if (next !== `${pathname}${search}${hash}`) window.history.replaceState(null, "", next);
}

const noStage: readonly PlaygroundControl[] = [];
const viewKeys = new Set<string>(Object.values(viewParams));

/**
 * A playground's settings, kept in the query string: `?speed=fast&gap=lg&stage-mode=dark`. On load
 * the values there are read; one that can't be taken falls back to its default and is dropped from
 * the URL. Each change after that rewrites the URL, so a copied address restores the same setup.
 * Until the reader picks a mode, the stage follows the site's light or dark mode.
 */
export function usePlaygroundState({
  controls: props,
  stage = noStage,
  themes,
  look,
}: PlaygroundStateOptions): PlaygroundState {
  const dark = useDarkMode();
  const controls = useMemo(() => [...props, ...stage], [props, stage]);
  const [values, setValues] = useState<ControlValues>(() => defaultValues(controls));
  const [picked, setPicked] = useState<PickedView>({});
  // The page's other query values, carried along; undefined until the address has been read.
  const [others, setOthers] = useState<URLSearchParams>();
  const [replay, setReplay] = useState(0);
  const ready = others !== undefined;

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setValues(valuesFromQuery(controls, query).values);
    setPicked(
      viewFromQuery(
        query,
        themes.map((theme) => theme.id),
      ),
    );
    setOthers(new URLSearchParams([...query].filter(([key]) => !viewKeys.has(key))));
  }, [controls, themes]);

  const applied = useMemo(
    () =>
      Object.fromEntries(
        controls.map((control) => {
          const value = values[control.prop];
          return [
            control.prop,
            value !== undefined && isValidValue(control, value) ? value : control.default,
          ];
        }),
      ),
    [controls, values],
  );

  const defaults = useMemo(() => defaultView(dark, look), [dark, look]);
  const view = useMemo(() => ({ ...defaults, ...picked }), [defaults, picked]);
  const query = useMemo(() => {
    const setup = new URLSearchParams(queryFor(controls, applied, others));
    for (const [key, value] of viewQuery(picked, defaults)) setup.set(key, value);
    return setup.toString();
  }, [controls, applied, others, picked, defaults]);

  useEffect(() => {
    if (ready) writeQuery(query);
  }, [ready, query]);

  const setValue = useCallback(
    (prop: string, value: ControlValue) => setValues((current) => ({ ...current, [prop]: value })),
    [],
  );
  const setView = useCallback(
    (change: PickedView) => setPicked((current) => ({ ...current, ...change })),
    [],
  );
  const resetValues = useCallback(
    () =>
      setValues((current) => ({
        ...defaultValues(props),
        ...Object.fromEntries(
          stage.map((control) => [control.prop, current[control.prop] ?? control.default]),
        ),
      })),
    [props, stage],
  );
  const resetView = useCallback(() => setPicked({}), []);
  const replayNow = useCallback(() => setReplay((count) => count + 1), []);

  return {
    values,
    applied,
    view,
    query,
    setValue,
    setView,
    resetValues,
    resetView,
    ready,
    replay,
    replayNow,
  };
}
