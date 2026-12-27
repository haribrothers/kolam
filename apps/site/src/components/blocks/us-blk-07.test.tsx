// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blockThemeCss, blockThemeOptions } from "@/lib/block-themes";
import { BlockThemeProvider, BlockThemeSelect, useShownTheme } from "./block-theme";

const stored = "kolam-docs-preview";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function Shown() {
  const shown = useShownTheme();
  return <b data-shown>{shown ? `${shown.theme} ${shown.mode}` : "waiting"}</b>;
}

function show(darkMode: boolean) {
  render(
    <BlockThemeProvider options={blockThemeOptions} css={blockThemeCss} darkMode={darkMode}>
      <BlockThemeSelect />
      <Shown />
    </BlockThemeProvider>,
  );
  return screen.getByRole("combobox", { name: "Preview theme" });
}

const preview = () => document.querySelector("[data-shown]")?.textContent;

describe("US-BLK-07 Change the preview theme", () => {
  it("says a block has no dark version, and keeps its preview light", () => {
    localStorage.setItem(stored, JSON.stringify({ theme: "indigo", mode: "dark" }));
    const select = show(false);
    expect(select.textContent).toBe("Neel Dark");
    expect(preview()).toBe("indigo light");
    const note = screen.getByRole("status");
    expect(note.textContent).toBe("This block has no dark version.");
    expect(select.getAttribute("aria-describedby")).toBe(note.id);
  });

  it("shows no note for a light theme, or for a block with a dark version", () => {
    localStorage.setItem(stored, JSON.stringify({ theme: "indigo", mode: "light" }));
    show(false);
    expect(screen.getByRole("status").textContent).toBe("");
    cleanup();
    localStorage.setItem(stored, JSON.stringify({ theme: "indigo", mode: "dark" }));
    show(true);
    expect(screen.getByRole("status").textContent).toBe("");
    expect(preview()).toBe("indigo dark");
  });

  it("starts with Kolam Light", () => {
    expect(show(true).textContent).toBe("Kolam Light");
    expect(preview()).toBe("kolam light");
  });
});
