import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { Pattern } from ".";

beforeEach(() => void stubCanvas());
afterEach(() => vi.restoreAllMocks());
const root = () => screen.getByTestId("pattern");

describe("US-MOT-26 Pattern", () => {
  it("fills the box with still, staggered pulli dots in the faint colour, behind its content", async () => {
    const { container } = render(
      <Pattern data-testid="pattern">
        <h2>Quietly set</h2>
      </Pattern>,
    );
    const dots = [...root().querySelectorAll("pattern circle")];
    expect(dots.map((dot) => [dot.getAttribute("cx"), dot.getAttribute("cy")])).toEqual([
      ["0.25", "0.25"],
      ["0.75", "0.75"],
    ]);
    expect(dots[0]).toHaveAttribute("fill", "var(--faint-foreground)");
    const layer = root().querySelector("[aria-hidden=true]");
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(root().innerHTML).not.toContain("animate");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("draws dots, a grid, kolam loops and hexagons too", () => {
    const { rerender } = render(<Pattern data-testid="pattern" />);
    const drawn = (["pulli", "dot", "grid", "kolam", "hexagon"] as const).map((kind) => {
      rerender(<Pattern kind={kind} data-testid="pattern" />);
      return root().querySelector("pattern")?.innerHTML;
    });
    expect(new Set(drawn).size).toBe(5);
  });

  it('fades out at the edges with fade="edges"', () => {
    const { rerender } = render(<Pattern data-testid="pattern" />);
    const svg = () => root().querySelector("svg")?.getAttribute("class");
    expect(svg()).not.toContain("mask-image");
    rerender(<Pattern fade="edges" data-testid="pattern" />);
    expect(svg()).toContain("radial-gradient(closest-side,black_35%,transparent)");
  });
});
