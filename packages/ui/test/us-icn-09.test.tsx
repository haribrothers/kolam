import { eachPrimitive } from "@internal/testing/primitives";
import { chartColors } from "@kolamui/icons/avatar";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { Avatar, implementations } from "../src/avatar";
import { PrimitivesProvider } from "../src/primitives";

describe.each(eachPrimitive(implementations))("US-ICN-09 Avatar art (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);
  const art = (container: HTMLElement) => container.querySelector("[data-slot=avatar-art]");

  it("draws generated art from the seed when asked, instead of the initials", () => {
    const { container } = renderIn(<Avatar name="Priya Raman" seed="priya" fallback="kolam" />);
    const svg = art(container) as SVGSVGElement;
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent).not.toContain("PR");
    const fill = (svg.querySelector("rect") as SVGRectElement).style.fill;
    expect(chartColors.map((colour) => colour.replace(/\s/g, ""))).toContain(
      fill.replace(/\s/g, ""),
    );
  });

  it("draws the same art for the same seed, and different art for another", () => {
    const one = renderIn(<Avatar seed="priya" fallback="geometric" />);
    const first = art(one.container)?.innerHTML;
    one.unmount();
    const two = renderIn(<Avatar seed="priya" fallback="geometric" />);
    expect(art(two.container)?.innerHTML).toBe(first);
    two.unmount();
    const three = renderIn(<Avatar seed="arjun" fallback="geometric" />);
    expect(art(three.container)?.innerHTML).not.toBe(first);
  });

  it("keeps the initials by default and keeps the name for screen readers", () => {
    const { container } = renderIn(<Avatar name="Priya Raman" />);
    expect(art(container)).toBeNull();
    expect(container.textContent).toContain("PR");
    container.remove();
    const withArt = renderIn(<Avatar name="Asha Iyer" fallback="kolam" />);
    expect(withArt.getByRole("img", { name: "Asha Iyer" })).toBeInTheDocument();
  });
});
