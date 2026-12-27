import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { primitiveNames } from "@internal/testing";
import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { expect } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../src/primitives";

export { primitiveNames };

const blocksDir = path.join(import.meta.dirname, "..", "blocks");

/** The AI blocks, by folder name. */
export async function aiBlockNames(): Promise<string[]> {
  return (await readdir(blocksDir)).filter((name) => name.startsWith("ai-")).sort();
}

/**
 * Checks that an AI block's item lists every core component and AI block its files import, and
 * nothing else, since the registry installs exactly what `uses` names.
 */
export async function expectAiUsesMatchImports(name: string) {
  const dir = path.join(blocksDir, name);
  const item = JSON.parse(await readFile(path.join(dir, "item.json"), "utf8")) as {
    uses: string[];
  };
  const files = (await readdir(dir)).filter(
    (file) => /\.tsx?$/.test(file) && !file.includes(".test."),
  );
  const imported = new Set<string>();
  for (const file of files) {
    const source = await readFile(path.join(dir, file), "utf8");
    for (const match of source.matchAll(/from "\.\.\/\.\.\/(?:src|lib)\/([a-z-]+)/g)) {
      if (match[1]) imported.add(match[1]);
    }
    for (const match of source.matchAll(/from "\.\.\/(ai-[a-z-]+)\//g)) {
      if (match[1]) imported.add(match[1]);
    }
  }
  expect([...imported].sort()).toEqual([...item.uses].sort());
}

/** Renders under one primitive library, which stays around the block when it rerenders. */
export function renderWith(name: (typeof primitiveNames)[number], ui: ReactElement) {
  return render(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <PrimitivesProvider value={name}>{children}</PrimitivesProvider>
    ),
  });
}

/** Runs axe on what is drawn, in light and then dark. */
export async function expectNoAxeIssues(container: Element) {
  const root = document.documentElement;
  for (const dark of [false, true]) {
    root.classList.toggle("dark", dark);
    expect((await axe(container)).violations).toEqual([]);
  }
  root.classList.remove("dark");
}

/** The text of every polite live region, in document order. */
export function liveTexts(container: ParentNode = document): string[] {
  return [...container.querySelectorAll('[role="status"], [aria-live="polite"]')]
    .map((region) => region.textContent?.trim() ?? "")
    .filter(Boolean);
}

/** Turns reduced motion on or off for components that ask the browser. */
export function stubReducedMotion(reduce: boolean) {
  const query = (media: string) => ({
    matches: reduce && media.includes("prefers-reduced-motion"),
    media,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
  Object.defineProperty(window, "matchMedia", { configurable: true, value: query });
}
