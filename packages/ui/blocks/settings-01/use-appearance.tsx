"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { type AccentId, accents } from "./accents";

export type Density = "compact" | "default" | "comfortable";

export const densities: readonly Density[] = ["compact", "default", "comfortable"];

export const defaultStorageKey = "kolam-settings-01";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One choice on `<html>` and in storage: `data-density` and `kolam-settings-01-density`. */
const attributes = {
  accent: "data-accent",
  density: "data-density",
  "reduced-motion": "data-reduced-motion",
} as const;
type Choice = keyof typeof attributes;

function read(storageKey: string, choice: Choice): string | null {
  try {
    const stored = localStorage.getItem(`${storageKey}-${choice}`);
    if (stored) return stored;
  } catch {
    // Storage can be blocked; what the page shows now still counts.
  }
  return document.documentElement.getAttribute(attributes[choice]);
}

/** Puts a choice on `<html>` and keeps it for the next visit; null takes it away. */
function write(storageKey: string, choice: Choice, value: string | null) {
  if (value === null) document.documentElement.removeAttribute(attributes[choice]);
  else document.documentElement.setAttribute(attributes[choice], value);
  try {
    if (value === null) localStorage.removeItem(`${storageKey}-${choice}`);
    else localStorage.setItem(`${storageKey}-${choice}`, value);
  } catch {
    // The choice still applies until the page is closed.
  }
}

/** The accent, density and motion choices of this device, kept on `<html>` and in storage. */
export function useAppearance(storageKey = defaultStorageKey) {
  const [accent, setAccent] = useState<AccentId>("vermilion");
  const [density, setDensity] = useState<Density>("default");
  const [reducedMotion, setReducedMotion] = useState(false);

  // Read after the first render, so it matches the server's.
  useIsomorphicLayoutEffect(() => {
    const storedAccent = read(storageKey, "accent");
    const knownAccent = accents.find(({ id }) => id === storedAccent);
    if (knownAccent) {
      setAccent(knownAccent.id);
      document.documentElement.setAttribute(attributes.accent, knownAccent.id);
    }
    const storedDensity = read(storageKey, "density");
    const knownDensity = densities.find((id) => id === storedDensity);
    if (knownDensity) {
      setDensity(knownDensity);
      document.documentElement.setAttribute(attributes.density, knownDensity);
    }
    if (read(storageKey, "reduced-motion") === "always") {
      setReducedMotion(true);
      document.documentElement.setAttribute(attributes["reduced-motion"], "always");
    }
  }, [storageKey]);

  return {
    accent,
    density,
    reducedMotion,
    setAccent(next: AccentId) {
      setAccent(next);
      write(storageKey, "accent", next);
    },
    setDensity(next: Density) {
      setDensity(next);
      write(storageKey, "density", next);
    },
    // Off takes the attribute away, so a system that asks for less motion still gets it.
    setReducedMotion(next: boolean) {
      setReducedMotion(next);
      write(storageKey, "reduced-motion", next ? "always" : null);
    },
  };
}

/**
 * Applies the stored density and motion choices before the first paint. Render it in the document
 * head beside `<ThemeScript accentStorageKey="kolam-settings-01-accent" />`, which does the same
 * for the mode and the accent. Its text depends only on its props, so a CSP hash allows it as well
 * as a nonce.
 */
export function AppearanceScript({
  storageKey = defaultStorageKey,
  nonce,
}: {
  storageKey?: string;
  nonce?: string;
}) {
  const code =
    `(function(){try{var d=document.documentElement,k=${JSON.stringify(storageKey).replaceAll("<", "\\u003c")},` +
    `v=localStorage.getItem(k+"-density");if(v)d.setAttribute("data-density",v);` +
    `if(localStorage.getItem(k+"-reduced-motion")==="always")d.setAttribute("data-reduced-motion","always")` +
    `}catch(e){}})()`;
  // A fixed script built only from the props above.
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: code }} />;
}
