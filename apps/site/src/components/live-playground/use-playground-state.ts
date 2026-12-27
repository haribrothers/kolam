"use client";

import type { EffectPreset } from "@kolamui/schema";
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
import { restoreFromBack } from "@/lib/live-playground/expanded";
import {
  matchPreset,
  type PresetBase,
  presetBase,
  presetNamed,
  presetParam,
  presetValues,
} from "@/lib/live-playground/presets";
import type { PlaygroundVariants } from "@/lib/live-playground/variants";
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
  /** The item's named presets, the first of them its defaults. */
  presets: readonly EffectPreset[];
  /** The preset the setup matches; undefined once the reader has made it their own. */
  preset?: string;
  /** What the code is written against: the preset the setup started from. */
  base: PresetBase;
  /** Sets every control to a preset's values. */
  choosePreset: (name: string) => void;
  /** How the stage is shown: theme, look, mode, direction and reduced motion. */
  view: PlaygroundView;
  /** The query string of the current setup: only what was changed. */
  query: string;
  setValue: (prop: string, value: ControlValue) => void;
  setView: (change: PickedView) => void;
  /** Every control back to its default, the first preset; the stage's own settings stay. */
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
  /** The item's named presets; left out, it has none. */
  presets?: readonly EffectPreset[];
  /** The item's variants: choosing another starts from that one's own preset. */
  variants?: PlaygroundVariants;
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
const noPresets: readonly EffectPreset[] = [];
const viewKeys = new Set<string>(Object.values(viewParams));

/**
 * A playground's settings, kept in the query string: `?preset=slow-train&gap=sm&stage-mode=dark`,
 * the preset the setup started from with what differs from it. On load
 * the values there are read; one that can't be taken falls back to its default and is dropped from
 * the URL. Each change after that rewrites the URL, so a copied address restores the same setup.
 * Until the reader picks a mode, the stage follows the site's light or dark mode.
 */
export function usePlaygroundState({
  controls: props,
  presets = noPresets,
  variants,
  stage = noStage,
  themes,
  look,
}: PlaygroundStateOptions): PlaygroundState {
  const dark = useDarkMode();
  const controls = useMemo(() => [...props, ...stage], [props, stage]);
  const start = variants?.start;
  const [values, setValues] = useState<ControlValues>(() => ({
    ...defaultValues(controls),
    ...(start ? presetNamed(presets, start)?.values : undefined),
  }));
  // The last preset the setup matched: what it differs from once it is the reader's own.
  const [started, setStarted] = useState<EffectPreset | undefined>(() =>
    presetNamed(presets, start),
  );
  const [picked, setPicked] = useState<PickedView>({});
  // The page's other query values, carried along; undefined until the address has been read.
  const [others, setOthers] = useState<URLSearchParams>();
  const [replay, setReplay] = useState(0);
  const ready = others !== undefined;

  useEffect(() => {
    restoreFromBack();
    const query = new URLSearchParams(window.location.search);
    const variant = variants?.presets[query.get(variants.prop) ?? ""];
    const named = presetNamed(presets, query.get(presetParam) ?? variant ?? start);
    setStarted(named);
    setValues(valuesFromQuery(controls, query, presetValues(props, named)).values);
    setPicked(
      viewFromQuery(
        query,
        themes.map((theme) => theme.id),
      ),
    );
    const known = (key: string) => viewKeys.has(key) || (key === presetParam && presets.length > 0);
    setOthers(new URLSearchParams([...query].filter(([key]) => !known(key))));
  }, [controls, props, presets, themes, variants, start]);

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

  const matched = useMemo(() => matchPreset(props, presets, applied), [props, presets, applied]);
  useEffect(() => {
    // Before the address is read every control is at its default, which says nothing yet.
    if (ready && matched) setStarted(matched);
  }, [ready, matched]);
  const base = useMemo(
    () => presetBase(props, presets, matched ?? started),
    [props, presets, matched, started],
  );

  const defaults = useMemo(() => defaultView(dark, look), [dark, look]);
  const view = useMemo(() => ({ ...defaults, ...picked }), [defaults, picked]);
  const first = presets[0]?.name ?? "";
  const query = useMemo(() => {
    // The preset the page opens with needs no name in the address; any other does.
    const from = base.name ?? first;
    const setup = new URLSearchParams(from === (start ?? first) ? [] : [[presetParam, from]]);
    const changed = new URLSearchParams(queryFor(controls, applied, others, base.values));
    for (const [key, value] of changed) setup.append(key, value);
    for (const [key, value] of viewQuery(picked, defaults)) setup.set(key, value);
    return setup.toString();
  }, [controls, applied, others, base, picked, defaults, first, start]);

  useEffect(() => {
    if (ready) writeQuery(query);
  }, [ready, query]);

  const setView = useCallback(
    (change: PickedView) => setPicked((current) => ({ ...current, ...change })),
    [],
  );
  // The stage's own settings, such as its sample content, stay as they are.
  const choosePreset = useCallback(
    (name: string) => {
      const preset = presetNamed(presets, name);
      setStarted(preset);
      setValues((current) => ({
        ...presetValues(props, preset),
        ...Object.fromEntries(
          stage.map((control) => [control.prop, current[control.prop] ?? control.default]),
        ),
      }));
    },
    [props, presets, stage],
  );
  const setValue = useCallback(
    (prop: string, value: ControlValue) => {
      const own = prop === variants?.prop ? variants.presets[String(value)] : undefined;
      if (own) choosePreset(own);
      else setValues((current) => ({ ...current, [prop]: value }));
    },
    [variants, choosePreset],
  );
  const resetValues = useCallback(() => choosePreset(start ?? first), [choosePreset, start, first]);
  const resetView = useCallback(() => setPicked({}), []);
  const replayNow = useCallback(() => setReplay((count) => count + 1), []);

  return {
    values,
    applied,
    presets,
    preset: matched?.name,
    base,
    choosePreset,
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
