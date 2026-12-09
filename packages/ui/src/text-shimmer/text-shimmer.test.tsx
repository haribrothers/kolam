import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextShimmer } from ".";

afterEach(() => observeScreen.reset());

describe("US-MOT-09 TextShimmer", () => {
  it("keeps the text as it is for screen readers", async () => {
    const { container } = render(
      <TextShimmer as="h2" className="text-4xl">
        Ship faster
      </TextShimmer>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Ship faster" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("sweeps a band of muted-foreground across foreground text, once per loop", () => {
    render(<TextShimmer data-testid="text">Ship faster</TextShimmer>);
    const classes = screen.getByTestId("text").className;
    expect(classes).toContain("from-foreground");
    expect(classes).toContain("via-muted-foreground");
    expect(classes).toContain("to-foreground");
    expect(classes).toContain("bg-clip-text");
    expect(classes).toContain(
      "animate-[kolam-text-shimmer_calc(var(--duration-loop)*var(--k-speed,1))_linear_infinite]",
    );
    expect(classes).toContain("text-transparent");
  });

  it("sweeps faster or slower with speed", () => {
    const { rerender } = render(<TextShimmer data-testid="text">Ship faster</TextShimmer>);
    const speed = () => screen.getByTestId("text").style.getPropertyValue("--k-speed");
    expect(speed()).toBe("1");
    rerender(
      <TextShimmer speed="slow" data-testid="text">
        Ship faster
      </TextShimmer>,
    );
    expect(speed()).toBe("1.5");
    rerender(
      <TextShimmer speed="fast" data-testid="text">
        Ship faster
      </TextShimmer>,
    );
    expect(speed()).toBe("0.5");
  });

  it("stops off screen and in a hidden tab", () => {
    render(<TextShimmer data-testid="text">Ship faster</TextShimmer>);
    const text = screen.getByTestId("text");
    expect(text).toHaveAttribute("data-paused");
    act(() => observeScreen.show(text));
    expect(text).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(text).toHaveAttribute("data-paused");
  });

  it("is plain foreground text with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<TextShimmer data-testid="text">Ship faster</TextShimmer>);
    const text = screen.getByTestId("text");
    expect(text).toHaveAttribute("data-still");
    expect(text.className).toContain("data-still:text-foreground");
    expect(text.className).toContain("motion-reduce:bg-none");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <TextShimmer data-testid="text">Ship faster</TextShimmer>
      </MotionConfig>,
    );
    expect(screen.getByTestId("text")).toHaveAttribute("data-still");
  });
});
