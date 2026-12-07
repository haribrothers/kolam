"use client";

import { useSyncExternalStore } from "react";

/**
 * A value shared by parts of one docs page that sit in different sections (a switch in one
 * section changes snippets in another). Each page section reads and sets it with `useShared`.
 */
export interface Shared<T> {
  get(): T;
  set(value: T): void;
  subscribe(listener: () => void): () => void;
}

export function shared<T>(initial: T): Shared<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useShared<T>(store: Shared<T>, serverValue?: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, () => serverValue ?? store.get());
  return [value, store.set];
}
