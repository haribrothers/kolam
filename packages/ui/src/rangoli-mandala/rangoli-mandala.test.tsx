import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { RangoliMandala } from ".";
import { rangoliMandalaPresets } from "./presets";
import { mandalaRings } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-58 RangoliMandala", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <RangoliMandala data-testid="box">
        <h2>Happy Onam</h2>
      </RangoliMandala>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Happy Onam" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<RangoliMandala data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<RangoliMandala data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 5 presets, the first of them its defaults", () => {
    expect(Object.keys(rangoliMandalaPresets)).toEqual([
      "onam-flowers",
      "marigold-ring",
      "mango-leaves",
      "chalk-circle",
      "peacock-court",
    ]);
    expect(Object.values(rangoliMandalaPresets)[0]).toEqual({});
  });

  it("turns rings of petals in alternate directions, each over the ambient duration", () => {
    const rings = mandalaRings({ rings: 4, petals: 12, shape: "lotus" });
    expect(rings).toHaveLength(4);
    expect(rings.map(({ turn }) => Math.sign(turn))).toEqual([1, -1, 1, -1]);
    render(<RangoliMandala data-testid="box" />);
    const drawn = screen.getByTestId("box").querySelectorAll("g");
    expect(drawn).toHaveLength(4);
    expect(drawn[0]?.getAttribute("class")).toContain("var(--duration-ambient)");
    expect(drawn[0]?.style.getPropertyValue("--k-turn")).toBe("120deg");
    expect(drawn[1]?.style.getPropertyValue("--k-turn")).toBe("-60deg");
  });

  it("draws 2 to 8 rings in theme colours, at rest with reduced motion", () => {
    const { rerender } = render(<RangoliMandala data-testid="box" rings={1} />);
    const rings = () => screen.getByTestId("box").querySelectorAll("g");
    expect(rings()).toHaveLength(2);
    rerender(<RangoliMandala data-testid="box" rings={20} color="chart-2" />);
    expect(rings()).toHaveLength(8);
    expect(rings()[0]?.querySelector("path")).toHaveAttribute(
      "fill",
      "var(--chart-2, var(--accent))",
    );
    expect(rings()[0]).toHaveClass("group-data-still/rangoli-mandala:animate-none");
  });
});
