// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BlockPreview } from "./block-preview";

const site = vi.hoisted(() => ({ dark: false }));
vi.mock("@/components/site/theme", () => ({ useDarkMode: () => site.dark }));

let near: () => void = () => {};

beforeEach(() => {
  site.dark = false;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        near = () => callback([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const frame = () => screen.queryByTitle("Verify code preview");

// A sandboxed frame that moves to another address crashes the tab in Firefox 162.
describe("the preview's frame never moves to another address", () => {
  it("is added only once it has its address", () => {
    render(<BlockPreview name="otp-01" title="Verify code" />);
    expect(frame()).toBeNull();
    act(() => near());
    expect(frame()?.getAttribute("src")).toBe("/preview/otp-01?mode=light");
  });

  it("is a new frame when the site's mode changes its address", () => {
    const { rerender } = render(<BlockPreview name="otp-01" title="Verify code" />);
    act(() => near());
    const first = frame();
    rerender(<BlockPreview name="otp-01" title="Verify code" />);
    expect(frame()).toBe(first);
    site.dark = true;
    rerender(<BlockPreview name="otp-01" title="Verify code" />);
    expect(frame()?.getAttribute("src")).toBe("/preview/otp-01?mode=dark");
    expect(frame()).not.toBe(first);
  });
});
