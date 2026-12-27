import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { Grain } from ".";

beforeEach(() => void stubCanvas());
afterEach(() => vi.restoreAllMocks());
const root = () => screen.getByTestId("grain");
const film = () => root().querySelector("svg");

describe("US-MOT-26 Grain", () => {
  it("covers the box with a fine grain at 6% that never catches the pointer", async () => {
    const { container } = render(
      <Grain data-testid="grain">
        <h2>Shot on film</h2>
      </Grain>,
    );
    expect(film()).toHaveAttribute("opacity", "0.06");
    expect(film()).toHaveClass("size-full");
    expect(film()?.parentElement).toHaveClass("pointer-events-none", "absolute", "inset-0");
    expect(film()?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("takes an opacity from 2% to 20%, in a theme colour", () => {
    const { rerender } = render(<Grain opacity={0} data-testid="grain" />);
    expect(film()).toHaveAttribute("opacity", "0.02");
    rerender(<Grain opacity={90} color="chart-4" data-testid="grain" />);
    expect(film()).toHaveAttribute("opacity", "0.2");
    expect(root().querySelector("feFlood")).toHaveAttribute(
      "flood-color",
      "var(--chart-4, var(--accent))",
    );
  });
});
