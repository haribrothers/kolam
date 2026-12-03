import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

describe.each(eachPrimitive(implementations))("Placeholder (%s)", (_name, Placeholder) => {
  it("renders a note named by its title, with a separator and the body", () => {
    render(<Placeholder title="Chart goes here">Data arrives soon.</Placeholder>);
    const note = screen.getByRole("note", { name: "Chart goes here" });
    expect(note).toHaveTextContent("Data arrives soon.");
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("leaves out the body when there are no children", () => {
    const { container } = render(<Placeholder title="Empty" />);
    expect(container.querySelectorAll("[role=note] > div:not([role=separator])")).toHaveLength(0);
  });

  it("passes className and other props to the root", () => {
    render(<Placeholder title="Slot" className="extra" data-testid="root" tone="dashed" />);
    const root = screen.getByTestId("root");
    expect(root).toHaveClass("extra");
    expect(root.className).toMatch(/border-dashed/);
  });

  it("has no axe violations", async () => {
    const { container } = render(<Placeholder title="Chart goes here">Soon.</Placeholder>);
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});
