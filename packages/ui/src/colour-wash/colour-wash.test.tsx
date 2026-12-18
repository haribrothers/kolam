import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { ColourWash } from ".";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});
const root = () => screen.getByTestId("wash");
const pools = () => [...root().querySelectorAll<HTMLElement>("[aria-hidden=true] > div > span")];

describe("US-MOT-26 ColourWash", () => {
  it("drifts three soft pools of chart-1, chart-2 and accent over the ambient duration", async () => {
    const { container } = render(
      <ColourWash data-testid="wash">
        <h2>Colour, gently</h2>
      </ColourWash>,
    );
    const images = pools().map((pool) => pool.style.backgroundImage);
    expect(images).toHaveLength(3);
    for (const [index, color] of ["var(--chart-1,", "var(--chart-2,", "var(--accent)"].entries()) {
      expect(images[index]).toContain(color);
    }
    expect(new Set(pools().map((pool) => pool.style.animationName)).size).toBe(3);
    expect(pools()[0]).toHaveClass(
      "[animation-duration:calc(var(--duration-ambient)/var(--k-speed))]",
    );
    expect(root().querySelector("[aria-hidden=true]")).toHaveClass("pointer-events-none", "-z-10");
    expect((await axe(container)).violations).toEqual([]);
  });

  it('shows the pools through soft vertical slats with style="blinds"', () => {
    render(<ColourWash style="blinds" data-testid="wash" />);
    expect(pools()[0]?.parentElement?.className).toContain("linear-gradient(to_right");
  });

  it('lets the pools merge where they meet with blend="gooey"', () => {
    render(<ColourWash blend="gooey" data-testid="wash" />);
    const id = root().querySelector("filter")?.id;
    expect(id).toBeTruthy();
    expect(pools()[0]?.parentElement?.style.filter).toContain(id);
  });

  it("adds the film grain with grain", () => {
    const { rerender } = render(<ColourWash data-testid="wash" />);
    expect(root().querySelector("[data-slot=grain]")).toBeNull();
    rerender(<ColourWash grain data-testid="wash" />);
    expect(root().querySelector("[data-slot=grain]")).not.toBeNull();
  });

  it("stops off screen and in a hidden tab, and rests with reduced motion", () => {
    const { unmount } = render(<ColourWash data-testid="wash" />);
    expect(root()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(root()));
    expect(root()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(root()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<ColourWash data-testid="wash" />);
    expect(root()).toHaveAttribute("data-still");
    expect(pools()[0]).toHaveClass("group-data-still/wash:animate-none");
  });
});
