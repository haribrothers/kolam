import { itemKind } from "@kolamui/schema";

/** What each kind of registry item is, in the order the publishing guide lists them. */
const descriptions: Readonly<Record<string, string>> = {
  component: "A component, copied to components/ui",
  block: "A section or page made of components",
  theme: "Tokens, or a link to a Studio theme",
  hook: "A React hook, copied to hooks",
  template: "A full page or set of screens",
  lib: "Helpers, copied to lib",
  skill: "Guidance files for coding agents",
  "motion-preset": "A motion preset: its CSS and its name, copied to lib/motion",
  effect: "A component effect: behaviour for every component with a slot, copied to lib/effects",
  look: "A look: tokens for borders, depth and surfaces, written into the global CSS file",
};

export interface ItemType {
  kind: string;
  description: string;
}

/**
 * Every item kind the registry format accepts, with its description. Throws when the format gains
 * a kind without a description here, or loses one, so the guide can't fall behind the format.
 */
export function itemTypes(kinds: readonly string[] = itemKind.options): ItemType[] {
  const missing = kinds.filter((kind) => !descriptions[kind]);
  if (missing.length > 0) {
    throw new Error(`The publishing guide has no description for item kind ${missing.join(", ")}.`);
  }
  const extra = Object.keys(descriptions).filter((kind) => !kinds.includes(kind));
  if (extra.length > 0) {
    throw new Error(`The registry format has no item kind ${extra.join(", ")}; remove it.`);
  }
  return Object.entries(descriptions).map(([kind, description]) => ({ kind, description }));
}
