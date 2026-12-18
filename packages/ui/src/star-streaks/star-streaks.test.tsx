import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { StarStreaks } from ".";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const sky = () => screen.getByTestId("sky");
const streaks = () => [...sky().querySelectorAll<HTMLElement>("[aria-hidden=true] span")];

describe("US-MOT-27 StarStreaks", () => {
  it("draws 12 decorative streaks behind its content, falling at a slant", async () => {
    const { container } = render(
      <StarStreaks data-testid="sky">
        <h2>Make a wish</h2>
      </StarStreaks>,
    );
    expect(streaks()).toHaveLength(12);
    expect(sky().querySelector("[aria-hidden=true]")).toHaveClass("pointer-events-none", "-z-10");
    expect(streaks()[0]?.parentElement?.style.getPropertyValue("--k-angle")).toBe("30deg");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("takes a count from 4 to 40, and a touch screen shows every other one", () => {
    const { rerender } = render(<StarStreaks count={1} data-testid="sky" />);
    expect(streaks()).toHaveLength(4);
    rerender(<StarStreaks count={500} data-testid="sky" />);
    expect(streaks()).toHaveLength(40);
    expect(streaks()[0]).toHaveClass("pointer-coarse:even:hidden");
  });

  it("sends each streak at intervals of its own, the same on every render", () => {
    const { unmount } = render(<StarStreaks data-testid="sky" />);
    const times = () => streaks().map((streak) => streak.style.getPropertyValue("--k-every"));
    const first = times();
    expect(new Set(first).size).toBe(12);
    expect(first[0]).toMatch(/^calc\(var\(--duration-ambient\)\*0\.\d+\)$/);
    unmount();
    render(<StarStreaks data-testid="sky" />);
    expect(times()).toEqual(first);
  });

  it("stops off screen and in a hidden tab, and holds each streak with reduced motion", () => {
    const { unmount } = render(<StarStreaks data-testid="sky" />);
    act(() => observeScreen.show(sky()));
    expect(sky()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(sky()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<StarStreaks data-testid="sky" />);
    expect(sky()).toHaveAttribute("data-still");
    expect(streaks()[0]).toHaveClass("group-data-still/streaks:animate-none");
  });
});
