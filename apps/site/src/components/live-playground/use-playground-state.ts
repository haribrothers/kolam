"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type ControlValue,
  type ControlValues,
  defaultValues,
  isValidValue,
  type PlaygroundControl,
  queryFor,
  valuesFromQuery,
} from "@/lib/live-playground/controls";

export interface PlaygroundState {
  /** What each control shows, as the reader set it. */
  values: ControlValues;
  /** What the preview and the code use: `values`, with any value the control can't take at its default. */
  applied: ControlValues;
  /** The query string of the current setup: only the changed controls. */
  query: string;
  setValue: (prop: string, value: ControlValue) => void;
  /** Every control back to its default; the stage's own settings stay. */
  reset: () => void;
  /** True once the query string has been read, so the page answers input. */
  ready: boolean;
}

/** Writes the setup into the address bar, keeping the page's other query values. */
function writeQuery(query: string) {
  const { pathname, hash } = window.location;
  const next = `${pathname}${query ? `?${query}` : ""}${hash}`;
  if (next !== `${pathname}${window.location.search}${hash}`) {
    window.history.replaceState(null, "", next);
  }
}

const noStage: readonly PlaygroundControl[] = [];

/**
 * A playground's settings, kept in the query string: `?speed=fast&gap=lg`. On load the values
 * there are read; a value a control can't take falls back to its default and is dropped from the
 * URL. Each change after that rewrites the URL, so a copied address restores the same setup.
 * `stage` holds settings of the stage itself, such as its sample content: they live in the URL
 * the same way, and Reset leaves them as they are.
 */
export function usePlaygroundState(
  props: readonly PlaygroundControl[],
  stage: readonly PlaygroundControl[] = noStage,
): PlaygroundState {
  const controls = useMemo(() => [...props, ...stage], [props, stage]);
  const [values, setValues] = useState<ControlValues>(() => defaultValues(controls));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { values: read } = valuesFromQuery(controls, new URLSearchParams(window.location.search));
    setValues(read);
    setReady(true);
  }, [controls]);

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

  const keep = useMemo(
    () => (ready ? new URLSearchParams(window.location.search) : undefined),
    [ready],
  );
  const query = useMemo(() => queryFor(controls, applied, keep), [controls, applied, keep]);

  useEffect(() => {
    if (ready) writeQuery(query);
  }, [ready, query]);

  const setValue = useCallback(
    (prop: string, value: ControlValue) => setValues((current) => ({ ...current, [prop]: value })),
    [],
  );
  const reset = useCallback(
    () =>
      setValues((current) => ({
        ...defaultValues(props),
        ...Object.fromEntries(
          stage.map((control) => [control.prop, current[control.prop] ?? control.default]),
        ),
      })),
    [props, stage],
  );

  return { values, applied, query, setValue, reset, ready };
}
