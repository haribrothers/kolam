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
    expect(classes).toContain("bg-[color:var(--k-dot,var(--faint-foreground))]");
    expect(classes).toContain("motion-reduce:animate-none");
  });

  it("crests in the accent colour and rests in the faint colour", () => {
    render(<PulliField data-testid="field" />);
    const keyframes = document.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("background-color:var(--k-crest,var(--accent))");
    expect(keyframes).toContain("background-color:var(--k-dot,var(--faint-foreground))");
    const field = screen.getByTestId("field");
    expect(field.style.getPropertyValue("--k-crest")).toBe("var(--accent)");
    expect(field.style.getPropertyValue("--k-dot")).toBe("var(--faint-foreground)");
  });

  it("draws 6 px dots by default, and dotSize sizes them from 2 to 12 px", () => {
    const { rerender } = render(<PulliField data-testid="field" />);
    const size = () => screen.getByTestId("field").style.getPropertyValue("--k-dot-size");
    expect(size()).toBe("6px");
    rerender(<PulliField dotSize={10} data-testid="field" />);
    expect(size()).toBe("10px");
    rerender(<PulliField dotSize={40} data-testid="field" />);
    expect(size()).toBe("12px");
    rerender(<PulliField dotSize={0} data-testid="field" />);
    expect(size()).toBe("2px");
  });

  it("never lets a dot grow past its cell, even at the crest", () => {
    render(<PulliField data-testid="field" />);
    const dot = screen.getByTestId("field").querySelector("span");
    // The size is capped at the cell's width and height, shrunk by the crest's 1.6× growth.
    expect(dot?.className).toContain(
      "w-[min(var(--k-dot-size,6px),100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)]",
    );
    expect(dot?.className).toContain("aspect-square");
    expect(screen.getByTestId("field").querySelector("[aria-hidden=true]")?.className).toContain(
      "[container-type:size]",
    );
    const keyframes = document.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("transform:scale(1.6)");
  });

  it("rests in another theme colour with dotColor, which the waves settle back to", () => {
    render(<PulliField dotSize={10} dotColor="muted-foreground" data-testid="field" />);
    const field = screen.getByTestId("field");
    expect(field.style.getPropertyValue("--k-dot")).toBe("var(--muted-foreground)");
    expect(field.style.getPropertyValue("--k-dot-size")).toBe("10px");
  });

  it.each([
    "faint-foreground",
    "muted-foreground",
    "border",
    "accent",
    "foreground",
    "chart-1",
    "chart-5",
  ] as const)("takes %s as its dot colour", (dotColor) => {
    render(<PulliField dotColor={dotColor} data-testid="field" />);
    expect(screen.getByTestId("field").style.getPropertyValue("--k-dot")).toBe(
      `var(--${dotColor})`,
    );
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
