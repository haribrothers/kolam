// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingDemo } from "./demos/onboarding";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("US-BLK-29 the getting-started sample", () => {
  it("opens the free command palette from Try it", async () => {
    render(<OnboardingDemo />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try it" }));
    expect(await screen.findByRole("dialog", { name: "Command palette" })).toBeTruthy();
  });

  it("ticks steps off until everything is set", () => {
    render(<OnboardingDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Start building" }));
    expect(screen.getByText("1 step left, about 1 minute")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Set up" }));
    expect(screen.getByRole("heading", { name: "You’re all set" })).toBeTruthy();
  });
});
