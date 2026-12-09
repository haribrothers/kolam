import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { PulliField } from ".";

afterEach(() => observeScreen.reset());

describe("US-MOT-09 PulliField", () => {
  it("draws a decorative dot grid behind its content", async () => {
    const { container } = render(
      <PulliField columns={5} rows={3} data-testid="field">
        <h2>Ship faster</h2>
      </PulliField>,
    );
    const field = screen.getByTestId("field");
    const grid = field.querySelector("[aria-hidden=true]");
    expect(grid?.children).toHaveLength(15);
    expect(screen.getByRole("heading", { name: "Ship faster" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("ripples out from the centre: each dot waits one --duration-fast per ring", () => {
    render(<PulliField columns={5} rows={3} data-testid="field" />);
    const dots = [...(screen.getByTestId("field").querySelectorAll("span") ?? [])];
    const ring = (index: number) => dots[index]?.style.getPropertyValue("--k-ring");
    expect(ring(7)).toBe("0");
    expect(ring(6)).toBe("1");
    expect(ring(0)).toBe("2");
    const classes = dots[0]?.className ?? "";
    expect(classes).toContain(
      "[animation-delay:calc(var(--duration-fast)*var(--k-ring)*var(--k-wave,1))]",
    );
    expect(classes).toContain("bg-faint-foreground");
    expect(classes).toContain("motion-reduce:animate-none");
  });

  it("crests in the accent colour and rests in the faint colour", () => {
    render(<PulliField data-testid="field" />);
    const keyframes = document.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("background-color:var(--k-crest,var(--accent))");
    expect(keyframes).toContain("background-color:var(--faint-foreground)");
    expect(screen.getByTestId("field").style.getPropertyValue("--k-crest")).toBe("var(--accent)");
  });

  it("crests in another theme colour with crest", () => {
    render(<PulliField crest="chart-2" data-testid="field" />);
    expect(screen.getByTestId("field").style.getPropertyValue("--k-crest")).toBe("var(--chart-2)");
  });

  it("stretches or shortens each wave with waveSpeed", () => {
    const { rerender } = render(<PulliField data-testid="field" />);
    const wave = () => screen.getByTestId("field").style.getPropertyValue("--k-wave");
    expect(wave()).toBe("1");
    rerender(<PulliField waveSpeed="slow" data-testid="field" />);
    expect(wave()).toBe("1.5");
    rerender(<PulliField waveSpeed="fast" data-testid="field" />);
    expect(wave()).toBe("0.5");
    const dot = screen.getByTestId("field").querySelector("span");
    expect(dot?.className).toContain("calc(var(--duration-loop)*2*var(--k-wave,1))");
  });

  it("plays only while on screen in a visible tab", () => {
    render(<PulliField data-testid="field" />);
    const field = screen.getByTestId("field");
    expect(field).toHaveAttribute("data-paused");
    act(() => observeScreen.show(field));
    expect(field).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(field).toHaveAttribute("data-paused");
  });

  it("holds still with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<PulliField data-testid="field" />);
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <PulliField data-testid="field" />
      </MotionConfig>,
    );
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
  });

  it("starts moving when a MotionConfig around it stops reducing motion", () => {
    const inConfig = (setting: "always" | "user") => (
      <MotionConfig reducedMotion={setting}>
        <PulliField data-testid="field" />
      </MotionConfig>
    );
    const { rerender } = render(inConfig("always"));
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
    rerender(inConfig("user"));
    expect(screen.getByTestId("field")).not.toHaveAttribute("data-still");
  });
});
