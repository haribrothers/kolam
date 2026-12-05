import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, Separator } from ".";

describe.each(eachPrimitive(implementations))("US-CMP-27 Separator (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("is ignored by assistive tech with no props", () => {
    const { container } = renderIn(<Separator />);
    expect(screen.queryByRole("separator")).toBeNull();
    const line = container.querySelector("[data-slot=separator]");
    expect(line).toHaveAttribute("role", "none");
    expect(line).toHaveAttribute("data-orientation", "horizontal");
    expect(line?.className).toMatch(/h-px/);
    expect(line?.className).toMatch(/\bbg-border\b/);
  });

  it("is a separator with decorative={false}, in either orientation", () => {
    renderIn(
      <>
        <Separator decorative={false} />
        <Separator decorative={false} orientation="vertical" />
      </>,
    );
    const [horizontal, vertical] = screen.getAllByRole("separator");
    expect(horizontal).not.toHaveAttribute("aria-orientation", "vertical");
    expect(vertical).toHaveAttribute("aria-orientation", "vertical");
    expect(vertical?.className).toMatch(/w-px/);
  });

  it("shows its label between two lines, read as text when decorative", () => {
    renderIn(<Separator label="or continue with" />);
    expect(screen.getByText("or continue with")).toBeVisible();
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("is a separator named by its label with decorative={false}", () => {
    renderIn(<Separator label="Danger zone" decorative={false} />);
    expect(screen.getByRole("separator", { name: "Danger zone" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <div>
        <p>Account</p>
        <Separator />
        <Separator label="or continue with" />
        <div role="toolbar" aria-label="Text">
          <button type="button">Bold</button>
          <Separator orientation="vertical" decorative={false} />
          <button type="button">Link</button>
        </div>
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
