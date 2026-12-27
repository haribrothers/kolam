import { act, render, screen } from "@testing-library/react";
import { type ReactNode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { BeamLines, type BeamLinesProps } from ".";
import { beamFlicker, beamLoops } from "./styles";

/** Where each element sits, by its test id: jsdom has no layout. */
let places: Record<string, [x: number, y: number]> = {};
beforeEach(() => {
  stubCanvas();
  places = { first: [0, 0], second: [0, 200], hub: [400, 100] };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const [x, y] = places[this.getAttribute("data-testid") ?? ""] ?? [0, 0];
    const size = places[this.getAttribute("data-testid") ?? ""] ? 40 : 0;
    return {
      left: x,
      top: y,
      right: x + size,
      bottom: y + size,
      width: size,
      height: size,
    } as DOMRect;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

function Joined({ children, ...props }: Partial<BeamLinesProps> & { children?: ReactNode }) {
  const [first, second, hub] = [useRef(null), useRef(null), useRef(null)];
  return (
    <BeamLines
      {...props}
      data-testid="lines"
      pairs={[
        [first, hub],
        [second, hub],
      ]}
    >
      <span ref={first} data-testid="first" />
      <span ref={second} data-testid="second" />
      <span ref={hub} data-testid="hub" />
      {children}
    </BeamLines>
  );
}
const root = () => screen.getByTestId("lines");
const lines = () =>
  [...root().querySelectorAll("[data-beam]")].map((line) => line.getAttribute("d"));

describe("US-MOT-27 BeamLines", () => {
  it("draws a decorative line between each pair of elements, from edge to edge", async () => {
    const { container } = render(<Joined curve={0} />);
    expect(lines()).toHaveLength(2);
    // From the first box's right side to the hub's left side, along the way between their middles.
    expect(lines()[0]).toBe("M40 25Q220 70 400 115");
    const layer = root().querySelector("[aria-hidden=true]");
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("sends a light along each line every 3 s, at 1.6 s to a loop", () => {
    render(<Joined />);
    expect(beamLoops * 1.6).toBe(3);
    const layer = root().querySelector<HTMLElement>("[aria-hidden=true]");
    expect(layer?.style.getPropertyValue("--k-every")).toBe("calc(var(--duration-loop)*1.875)");
    const light = root().querySelector("[pathLength='1']");
    expect(light?.getAttribute("class")).toContain("animate-[kolam-beam_var(--k-every)");
    expect(light).toHaveAttribute("stroke", "var(--accent)");
  });

  it("draws a thin bright line with style laser", () => {
    render(<Joined style="laser" width={2} />);
    const widths = [...root().querySelectorAll('path[stroke="var(--accent)"]')].map((path) =>
      path.getAttribute("stroke-width"),
    );
    expect(widths).toContain("1");
  });

  it("sends arcs that change at most 3 times a second with style arcs, at any speed", () => {
    render(<Joined style="arcs" speed={2} />);
    expect(root().querySelectorAll("g > g")).toHaveLength(8);
    for (const speed of [0.5, 1, 1.2, 2]) {
      // Four forms take turns in one round.
      expect(4 / (1.6 / beamFlicker(speed))).toBeLessThanOrEqual(3);
    }
  });

  it("draws the lines again when an end moves or changes size", async () => {
    render(<Joined curve={0} />);
    const before = lines();
    places.hub = [600, 100];
    await act(async () => {
      screen.getByTestId("hub").style.translate = "200px";
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(lines()[0]).not.toBe(before[0]);
    expect(lines()[0]).toContain("600 ");
  });

  it("leaves out a pair whose element isn't there", () => {
    const gone = { current: null };
    render(<BeamLines data-testid="lines" pairs={[[gone, gone]]} />);
    expect(lines()).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and holds still with reduced motion", () => {
    const { unmount } = render(<Joined />);
    expect(root()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(root()));
    expect(root()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(root()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<Joined />);
    expect(root()).toHaveAttribute("data-still");
    expect(root().querySelector("[pathLength='1']")?.getAttribute("class")).toContain(
      "group-data-still/beam:animate-none",
    );
  });
});
