import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

describe.each(eachPrimitive(implementations))("Label (%s)", (_name, Label) => {
  it("names its control and focuses it on click", async () => {
    render(
      <>
        <Label htmlFor="name">Display name</Label>
        <input id="name" />
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Display name" });
    await userEvent.click(screen.getByText("Display name"));
    expect(input).toHaveFocus();
  });

  it("is 13 px medium text", () => {
    render(<Label htmlFor="x">Display name</Label>);
    const label = screen.getByText("Display name");
    expect(label.className).toMatch(/text-\[0\.8125rem\]/);
    expect(label.className).toMatch(/font-medium/);
  });

  it("shows the required mark as Work email *, keeping it out of the name", () => {
    render(
      <>
        <Label htmlFor="email" required>
          Work email
        </Label>
        <input id="email" />
      </>,
    );
    expect(screen.getByText("Work email").closest("label")).toHaveTextContent("Work email *");
    expect(screen.getByText("*", { exact: false })).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("*", { exact: false }).className).toMatch(/text-danger-text/);
    expect(screen.getByRole("textbox", { name: "Work email" })).toBeInTheDocument();
  });

  it("shows Company (optional)", () => {
    render(
      <>
        <Label htmlFor="company" optional>
          Company
        </Label>
        <input id="company" />
      </>,
    );
    expect(screen.getByText("Company").closest("label")).toHaveTextContent("Company (optional)");
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Company (optional)");
  });

  it("dims when disabled", () => {
    render(
      <Label htmlFor="team" disabled>
        Team ID
      </Label>,
    );
    expect(screen.getByText("Team ID")).toHaveAttribute("data-disabled");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Label htmlFor="a" required>
          Work email
        </Label>
        <input id="a" />
        <Label htmlFor="b" optional>
          Company
        </Label>
        <input id="b" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
