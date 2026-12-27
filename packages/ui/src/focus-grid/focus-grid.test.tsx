import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Card, CardTitle } from "../card";
import { FocusGrid, type FocusGridProps } from ".";

afterEach(() => observeScreen.reset());

const show = (props: Partial<FocusGridProps> = {}) =>
  render(
    <FocusGrid {...props}>
      <Card href="#one">
        <CardTitle>Coast</CardTitle>
      </Card>
      <Card href="#two">
        <CardTitle>Hills</CardTitle>
      </Card>
    </FocusGrid>,
  );
const grid = () => document.querySelector("[data-slot=focus-grid]") as HTMLElement;
const veil = () => grid().querySelector<HTMLElement>(":scope > [aria-hidden=true]");

describe("US-MOT-31 FocusGrid", () => {
  it("fades the others to 60% while one is hovered or focused, never the one with focus", () => {
    show();
    expect(grid().style.getPropertyValue("--k-dim")).toBe("0.6");
    expect(grid().className).toContain("opacity-(--k-dim)");
    expect(grid().className).toMatch(/:hover/);
    expect(grid().className).toMatch(/:focus-within|focus-visible/);
  });

  it('turns the others grey with dimStyle="greyscale"', () => {
    show({ dimStyle: "greyscale" });
    expect(grid().className).toMatch(/grayscale/);
    expect(grid().className).not.toContain("opacity-(--k-dim)");
  });

  it('brings colour back in a soft circle round the pointer with reveal="pointer"', () => {
    show({ dimStyle: "greyscale", reveal: "pointer" });
    expect(veil()).not.toHaveAttribute("data-on");
    grid().getBoundingClientRect = () =>
      ({ left: 10, top: 20, width: 400, height: 300 }) as DOMRect;
    fireEvent.pointerMove(grid(), { clientX: 110, clientY: 80, pointerType: "mouse" });
    expect(veil()).toHaveAttribute("data-on");
    expect(grid().style.getPropertyValue("--k-x")).toBe("100.0px");
    expect(grid().style.getPropertyValue("--k-y")).toBe("60.0px");
    expect(veil()?.className).toContain("radial-gradient(circle");
    fireEvent.pointerLeave(grid());
    expect(veil()).not.toHaveAttribute("data-on");
  });

  it("changes at once under reduced motion", () => {
    systemReduces(true);
    show();
    expect(grid()).toHaveAttribute("data-still");
    expect(grid().className).toMatch(/data-still[^ ]*:transition-none/);
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ dimStyle: "greyscale", reveal: "pointer" });
    expect((await axe(container)).violations).toEqual([]);
  });
});
