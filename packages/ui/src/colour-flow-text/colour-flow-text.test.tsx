import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { ColourFlowText } from ".";

afterEach(() => observeScreen.reset());

const text = () => screen.getByTestId("text");

describe("US-MOT-24 ColourFlowText", () => {
  it("drifts chart-1, chart-2 and accent through the letters over --duration-ambient", () => {
    render(<ColourFlowText data-testid="text">Ship faster</ColourFlowText>);
    const { style, className } = text();
    expect(style.getPropertyValue("--k-c1")).toContain("--chart-1");
    expect(style.getPropertyValue("--k-c2")).toContain("--chart-2");
    expect(style.getPropertyValue("--k-c3")).toContain("var(--accent)");
    // All three are in the one gradient, blended in oklch.
    const flow = style.getPropertyValue("--k-flow");
    for (const colour of ["--k-c1", "--k-c2", "--k-c3"]) expect(flow).toContain(`var(${colour})`);
    expect(flow).toContain("in oklch");
    expect(className).toContain(
      "animation-duration:calc(var(--duration-ambient,calc(var(--duration-trace)*10))*var(--k-speed,1))",
    );
    expect(style.getPropertyValue("--k-speed")).toBe("1");
    expect(className).toContain("bg-clip-text");
  });

  it("brings a theme colour nearer the text's so it reads, and leaves any other as it is", () => {
    render(
      <ColourFlowText data-testid="text" color2="#0055aa">
        Ship
      </ColourFlowText>,
    );
    expect(text().style.getPropertyValue("--k-c1")).toContain("var(--foreground)");
    expect(text().style.getPropertyValue("--k-c2")).toBe("#0055aa");
  });

  it("falls back to accent-text where text can't be filled", () => {
    render(<ColourFlowText data-testid="text">Ship faster</ColourFlowText>);
    const classes = text().className.split(" ");
    expect(classes).toContain("text-accent-text");
    // The letters are cleared only where the fill is supported.
    expect(classes).not.toContain("text-transparent");
  });

  it("fills with soft pools or an image, and with the gradient when there is no image", () => {
    const { rerender } = render(
      <ColourFlowText data-testid="text" fill="mesh">
        Ship
      </ColourFlowText>,
    );
    expect(text().className).toContain("--k-pools");
    expect(text().style.getPropertyValue("--k-pools")).toContain("radial-gradient");
    rerender(
      <ColourFlowText data-testid="text" fill="image" src="/lake.webp">
        Ship
      </ColourFlowText>,
    );
    expect(text().style.getPropertyValue("--k-picture")).toContain('url("/lake.webp")');
    rerender(
      <ColourFlowText data-testid="text" fill="image">
        Ship
      </ColourFlowText>,
    );
    expect(text()).toHaveAttribute("data-fill", "gradient");
  });

  it("stays real text, read once", async () => {
    const { container } = render(<ColourFlowText as="h2">Ship faster</ColourFlowText>);
    expect(screen.getByRole("heading", { name: "Ship faster" })).toHaveTextContent(/^Ship faster$/);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen", () => {
    render(<ColourFlowText data-testid="text">Ship</ColourFlowText>);
    expect(text()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(text()));
    expect(text()).not.toHaveAttribute("data-paused");
  });

  it("holds its colours still under reduced motion", () => {
    systemReduces(true);
    const { unmount } = render(<ColourFlowText data-testid="text">Ship</ColourFlowText>);
    expect(text()).toHaveAttribute("data-still");
    expect(text().className).toContain("data-still:animate-none");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <ColourFlowText data-testid="text">Ship</ColourFlowText>
      </MotionConfig>,
    );
    expect(text()).toHaveAttribute("data-still");
  });
});
