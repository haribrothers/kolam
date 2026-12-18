import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { DawnGlow } from ".";
import { glowColors } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});
const root = () => screen.getByTestId("glow");
const light = () => root().querySelector<HTMLElement>("[aria-hidden=true] > div");

describe("US-MOT-26 DawnGlow", () => {
  it("drifts bands of the five chart colours behind its content", async () => {
    const { container } = render(
      <DawnGlow data-testid="glow">
        <h2>Up with the sun</h2>
      </DawnGlow>,
    );
    // jsdom drops gradients sized in container units, so the browser tests look at the bands.
    expect(glowColors).toEqual(["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]);
    expect(light()?.firstElementChild?.firstElementChild).toHaveClass(
      "[animation-duration:calc(var(--duration-ambient)/var(--k-speed))]",
    );
    expect(root().querySelector("[aria-hidden=true]")).toHaveClass("pointer-events-none", "-z-10");
    expect((await axe(container)).violations).toEqual([]);
  });

  it('halves its strength with intensity="soft"', () => {
    const { rerender } = render(<DawnGlow data-testid="glow" />);
    const normal = Number(light()?.style.opacity);
    rerender(<DawnGlow intensity="soft" data-testid="glow" />);
    expect(Number(light()?.style.opacity)).toBe(normal / 2);
  });

  it("stops off screen and in a hidden tab, and holds still with reduced motion", () => {
    const { unmount } = render(<DawnGlow data-testid="glow" />);
    act(() => observeScreen.show(root()));
    expect(root()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(root()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<DawnGlow data-testid="glow" />);
    expect(root()).toHaveAttribute("data-still");
    expect(light()?.firstElementChild).toHaveClass("group-data-still/glow:animate-none");
  });
});
