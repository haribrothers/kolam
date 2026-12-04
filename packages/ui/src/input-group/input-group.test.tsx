import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { InputGroup } from ".";

describe("US-CMP-05 InputGroup", () => {
  it('includes a currency addon in the accessible name ("₹ … per month")', () => {
    render(
      <>
        <label htmlFor="price">Monthly price</label>
        <InputGroup id="price" start="₹" end="per month" startInName endInName />
      </>,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Monthly price ₹ per month");
  });

  it("adds a meaningful addon to an aria-label too", () => {
    render(<InputGroup aria-label="Price" start="₹" startInName />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleName("Price ₹");
  });

  it('keeps decorative addons ("https://", ".dev") out of the name', () => {
    render(
      <>
        <label htmlFor="site">Website</label>
        <InputGroup id="site" start="https://" end=".dev" defaultValue="acme" />
      </>,
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleName("Website");
    expect(screen.getByText("https://")).toBeVisible();
    expect(screen.getByText(".dev")).toBeVisible();
  });

  it("reaches the input first, then the attached button", async () => {
    render(
      <InputGroup
        aria-label="Email"
        type="email"
        end={
          <button type="button" className="bg-primary px-4 text-primary-foreground">
            Invite
          </button>
        }
      />,
    );
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Invite" })).toHaveFocus();
  });

  it("sizes as sm, md or lg and passes typing through to the input", async () => {
    const { rerender } = render(<InputGroup aria-label="Site" size="sm" />);
    expect(screen.getByRole("textbox").parentElement?.className).toMatch(/\bh-control-sm\b/);
    rerender(<InputGroup aria-label="Site" size="lg" />);
    expect(screen.getByRole("textbox").parentElement?.className).toMatch(/\bh-control-lg\b/);
    await userEvent.type(screen.getByRole("textbox"), "acme");
    expect(screen.getByRole("textbox")).toHaveValue("acme");
  });

  it("marks the input invalid and shows the danger border on the group", () => {
    render(<InputGroup aria-label="Site" start="https://" invalid />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.parentElement?.className).toMatch(/has-aria-invalid:border-danger/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <label htmlFor="axe-site">Website</label>
        <InputGroup id="axe-site" start="https://" end=".dev" />
        <label htmlFor="axe-price">Monthly price</label>
        <InputGroup id="axe-price" start="₹" end="per month" startInName endInName />
        <InputGroup
          aria-label="Email"
          end={
            <button type="button" className="bg-primary text-primary-foreground">
              Invite
            </button>
          }
        />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
