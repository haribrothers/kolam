import { defineEffect } from "@kolamui/motion";
import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Effect, ThemeProvider } from ".";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  return () => vi.unstubAllGlobals();
});

/** An effect that records each install and clean-up, in order. */
function recorded(id: string, log: string[]): Effect {
  return {
    id,
    install() {
      log.push(`+${id}`);
      return () => log.push(`-${id}`);
    },
  };
}

describe("US-MOT-17 ThemeProvider effects", () => {
  it("installs each effect once when it mounts", () => {
    const log: string[] = [];
    render(
      <ThemeProvider effects={[recorded("ripple", log), recorded("glow", log)]}>
        <p>App</p>
      </ThemeProvider>,
    );
    expect(log).toEqual(["+ripple", "+glow"]);
  });

  it("cleans every effect up when it unmounts", () => {
    const log: string[] = [];
    const view = render(
      <ThemeProvider effects={[recorded("ripple", log), recorded("glow", log)]}>
        <p>App</p>
      </ThemeProvider>,
    );
    view.unmount();
    expect(log).toEqual(["+ripple", "+glow", "-ripple", "-glow"]);
  });

  it("doesn't reinstall on a re-render, even with a new array or a new object of the same id", () => {
    const log: string[] = [];
    const ripple = recorded("ripple", log);
    const view = render(
      <ThemeProvider effects={[ripple]}>
        <p>One</p>
      </ThemeProvider>,
    );
    view.rerender(
      <ThemeProvider effects={[ripple]}>
        <p>Two</p>
      </ThemeProvider>,
    );
    view.rerender(
      <ThemeProvider effects={[recorded("ripple", log)]} defaultMode="dark">
        <p>Three</p>
      </ThemeProvider>,
    );
    expect(log).toEqual(["+ripple"]);
  });

  it("cleans up an effect that leaves the list and keeps the others running", () => {
    const log: string[] = [];
    const ripple = recorded("ripple", log);
    const glow = recorded("glow", log);
    const view = render(<ThemeProvider effects={[ripple, glow]}>App</ThemeProvider>);
    view.rerender(<ThemeProvider effects={[glow]}>App</ThemeProvider>);
    expect(log).toEqual(["+ripple", "+glow", "-ripple"]);
    view.rerender(<ThemeProvider effects={[]}>App</ThemeProvider>);
    expect(log).toEqual(["+ripple", "+glow", "-ripple", "-glow"]);
    view.rerender(<ThemeProvider>App</ThemeProvider>);
    expect(log).toHaveLength(4);
  });

  it("installs an effect that joins the list later", () => {
    const log: string[] = [];
    const ripple = recorded("ripple", log);
    const view = render(<ThemeProvider>App</ThemeProvider>);
    expect(log).toEqual([]);
    view.rerender(<ThemeProvider effects={[ripple]}>App</ThemeProvider>);
    view.rerender(<ThemeProvider effects={[ripple, recorded("glow", log)]}>App</ThemeProvider>);
    expect(log).toEqual(["+ripple", "+glow"]);
  });

  it("runs an effect listed twice once", () => {
    const log: string[] = [];
    const ripple = recorded("ripple", log);
    render(<ThemeProvider effects={[ripple, ripple]}>App</ThemeProvider>);
    expect(log).toEqual(["+ripple"]);
  });

  it("leaves one install running after React's strict double mount", () => {
    const log: string[] = [];
    const view = render(
      <StrictMode>
        <ThemeProvider effects={[recorded("ripple", log)]}>App</ThemeProvider>
      </StrictMode>,
    );
    expect(log).toEqual(["+ripple", "-ripple", "+ripple"]);
    view.unmount();
    expect(log).toEqual(["+ripple", "-ripple", "+ripple", "-ripple"]);
  });

  it("runs nothing on the server", () => {
    const log: string[] = [];
    const markup = renderToString(
      <ThemeProvider effects={[recorded("ripple", log)]}>
        <p>App</p>
      </ThemeProvider>,
    );
    expect(markup).toBe("<p>App</p>");
    expect(log).toEqual([]);
  });

  it("takes an effect made with defineEffect, and stops it for good on unmount", () => {
    const listeners = { added: 0, removed: 0 };
    const ripple = defineEffect({
      id: "ripple",
      name: "Ripple",
      description: "Ink spreads from where you press a button.",
      reducedMotion: "none",
      install() {
        listeners.added += 1;
        return () => {
          listeners.removed += 1;
        };
      },
    });
    const view = render(<ThemeProvider effects={[ripple]}>App</ThemeProvider>);
    view.rerender(<ThemeProvider effects={[ripple]}>App again</ThemeProvider>);
    expect(listeners).toEqual({ added: 1, removed: 0 });
    view.unmount();
    expect(listeners).toEqual({ added: 1, removed: 1 });
  });
});
