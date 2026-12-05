import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ThemeProvider, ThemeScript, useTheme } from ".";
import { ThemeProviderDemo } from "./theme-provider.demo";

let prefersDark = false;
const listeners = new Set<() => void>();

function setSystemDark(dark: boolean) {
  prefersDark = dark;
  for (const listener of listeners) listener();
}

beforeEach(() => {
  prefersDark = false;
  listeners.clear();
  localStorage.clear();
  document.documentElement.removeAttribute("data-mode");
  document.documentElement.removeAttribute("data-theme");
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === "(prefers-color-scheme: dark)" && prefersDark;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});

afterEach(() => vi.unstubAllGlobals());

function Probe() {
  const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();
  return (
    <div>
      <output aria-label="mode">{`${mode}/${resolvedMode}/${theme ?? "default"}`}</output>
      <button type="button" onClick={() => setMode("dark")}>
        Dark
      </button>
      <button type="button" onClick={() => setTheme("high-contrast")}>
        High contrast
      </button>
    </div>
  );
}

const html = () => document.documentElement;

describe("ThemeProvider", () => {
  it("stores the chosen mode and applies it to <html>", async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(html()).toHaveAttribute("data-mode", "dark");
    expect(localStorage.getItem("kolam-mode")).toBe("dark");
    expect(screen.getByLabelText("mode")).toHaveTextContent("dark/dark/default");
  });

  it("follows the OS colour scheme without a reload while the mode is system", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(html()).toHaveAttribute("data-mode", "light");
    act(() => setSystemDark(true));
    expect(html()).toHaveAttribute("data-mode", "dark");
    expect(screen.getByLabelText("mode")).toHaveTextContent("system/dark/default");
  });

  it("reads the stored mode on start", () => {
    localStorage.setItem("kolam-mode", "dark");
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(html()).toHaveAttribute("data-mode", "dark");
  });

  it("sets and stores the theme", async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "High contrast" }));
    expect(html()).toHaveAttribute("data-theme", "high-contrast");
    expect(localStorage.getItem("kolam-theme")).toBe("high-contrast");
  });

  it("explains a missing provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow("useTheme needs a ThemeProvider above it.");
  });

  it("has an accessible switcher demo", async () => {
    const { container } = render(<ThemeProviderDemo />);
    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(html()).toHaveAttribute("data-mode", "dark");
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("ThemeScript", () => {
  const run = (markup: string) => {
    const code = /<script[^>]*>(.*)<\/script>/s.exec(markup)?.[1] ?? "";
    new Function(code)();
  };

  it("renders the same script text on every request", () => {
    expect(renderToStaticMarkup(<ThemeScript />)).toBe(renderToStaticMarkup(<ThemeScript />));
  });

  it("carries the CSP nonce", () => {
    expect(renderToStaticMarkup(<ThemeScript nonce="abc123" />)).toContain('nonce="abc123"');
  });

  it("applies the stored mode before paint", () => {
    localStorage.setItem("kolam-mode", "dark");
    run(renderToStaticMarkup(<ThemeScript />));
    expect(html()).toHaveAttribute("data-mode", "dark");
  });

  it("falls back to the OS colour scheme", () => {
    prefersDark = true;
    run(renderToStaticMarkup(<ThemeScript />));
    expect(html()).toHaveAttribute("data-mode", "dark");
  });

  it("copies the stored accent to data-accent", () => {
    localStorage.setItem("kolam-settings-01-accent", "indigo");
    run(renderToStaticMarkup(<ThemeScript accentStorageKey="kolam-settings-01-accent" />));
    expect(html()).toHaveAttribute("data-accent", "indigo");
  });

  it("sets no data-accent when the key is empty or missing", () => {
    html().removeAttribute("data-accent");
    run(renderToStaticMarkup(<ThemeScript accentStorageKey="kolam-settings-01-accent" />));
    expect(html()).not.toHaveAttribute("data-accent");
    localStorage.setItem("kolam-settings-01-accent", "");
    run(renderToStaticMarkup(<ThemeScript accentStorageKey="kolam-settings-01-accent" />));
    expect(html()).not.toHaveAttribute("data-accent");
  });
});
