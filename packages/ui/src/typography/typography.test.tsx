import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Typography } from ".";

describe("US-CMP-27 Typography", () => {
  it("sets the type scale on plain elements: h1 36, h2 28, h3 22, h4 18, body 15, small 13", () => {
    render(<Typography data-testid="type">Text</Typography>);
    const className = screen.getByTestId("type").className;
    expect(className).toMatch(/\[&_:where\(h1\)\]:text-\[2\.25rem\]/);
    expect(className).toMatch(/\[&_:where\(h2\)\]:text-\[1\.75rem\]/);
    expect(className).toMatch(/\[&_:where\(h3\)\]:text-\[1\.375rem\]/);
    expect(className).toMatch(/\[&_:where\(h4\)\]:text-\[1\.125rem\]/);
    expect(className).toMatch(/(^| )text-\[0\.9375rem\]/);
    expect(className).toMatch(/(^| )leading-\[1\.6\]/);
    expect(className).toMatch(/\[&_:where\(small\)\]:text-\[0\.8125rem\]/);
  });

  it("caps prose lines and adds rhythm only in the prose variant", () => {
    const { rerender } = render(<Typography data-testid="type">Text</Typography>);
    expect(screen.getByTestId("type").className).not.toMatch(/max-w-/);
    expect(screen.getByTestId("type")).toHaveAttribute("data-variant", "default");
    rerender(
      <Typography data-testid="type" variant="prose">
        Text
      </Typography>,
    );
    expect(screen.getByTestId("type").className).toMatch(/max-w-\[48ch\]/);
    expect(screen.getByTestId("type")).toHaveAttribute("data-variant", "prose");
  });

  it("keeps the caller's class and the elements it is given", () => {
    render(
      <Typography className="mt-8">
        <h2>Pricing</h2>
        <blockquote>Quotes sit on a thin rule.</blockquote>
      </Typography>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Pricing" }).parentElement?.className,
    ).toMatch(/mt-8/);
    expect(screen.getByText("Quotes sit on a thin rule.").tagName).toBe("BLOCKQUOTE");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Typography variant="prose">
        <h2>Heading</h2>
        <p className="lead">Lead.</p>
        <p>
          Body with <code>code</code> and <a href="#changelog">the changelog</a>.
        </p>
        <ul>
          <li>One</li>
        </ul>
      </Typography>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
