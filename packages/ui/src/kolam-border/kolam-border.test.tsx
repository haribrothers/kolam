import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { KolamBorder } from ".";
import { kolamBorderPresets } from "./presets";
import { borderDrawing } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-58 KolamBorder", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <KolamBorder data-testid="box">
        <h2>Welcome in</h2>
      </KolamBorder>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Welcome in" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<KolamBorder data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<KolamBorder data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(kolamBorderPresets)).toEqual([
      "doorstep",
      "lotus-pond",
      "temple-sari",
      "indigo-hem",
    ]);
    expect(Object.values(kolamBorderPresets)[0]).toEqual({});
  });

  const widths = (width: number) =>
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);

  it("draws along the bottom edge with trace once it is seen, and stays drawn", () => {
    widths(800);
    render(<KolamBorder data-testid="box" />);
    const box = screen.getByTestId("box");
    const bands = () => [...box.querySelectorAll("svg")].map((band) => band.dataset.side);
    expect(bands()).toEqual(["bottom"]);
    expect(box).not.toHaveAttribute("data-drawn");
    expect(box.querySelector("path")?.getAttribute("class")).toContain("var(--duration-trace)");
    act(() => observeScreen.show(box));
    expect(box).toHaveAttribute("data-drawn");
    act(() => observeScreen.hideTab());
    expect(box).toHaveAttribute("data-drawn");
  });

  it("runs from the start of the edge to its end, 48 px deep by default", () => {
    widths(800);
    const { rerender } = render(<KolamBorder data-testid="box" side="both" />);
    const box = screen.getByTestId("box");
    expect([...box.querySelectorAll("svg")].map((band) => band.dataset.side)).toEqual([
      "top",
      "bottom",
    ]);
    const layer = box.querySelector<HTMLElement>("[aria-hidden=true]");
    expect(layer?.style.getPropertyValue("--k-depth")).toBe("48px");
    rerender(<KolamBorder data-testid="box" depth={96} />);
    expect(layer?.style.getPropertyValue("--k-depth")).toBe("96px");
    for (const pattern of ["sikku", "lotus", "temple"] as const) {
      const { dots } = borderDrawing({ pattern, depth: 48, lineWidth: 2 }, 800);
      const across = dots.map(([x]) => x);
      expect([Math.min(...across) < 60, Math.max(...across) > 740]).toEqual([true, true]);
    }
  });

  it("redraws on resize without playing again", () => {
    const width = widths(800);
    let resized = () => {};
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<KolamBorder data-testid="box" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    const line = screen.getByTestId("box").querySelector("path");
    const before = line?.getAttribute("d");
    width.mockReturnValue(400);
    act(() => resized());
    // The same element with the same animation, so it doesn't start over.
    expect(screen.getByTestId("box").querySelector("path")).toBe(line);
    expect(line?.getAttribute("d")).not.toBe(before);
    vi.unstubAllGlobals();
  });
});
