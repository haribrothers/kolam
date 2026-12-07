import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

describe.each(eachPrimitive(implementations))("US-CMP-06 Switch (%s)", (_name, Switch) => {
  it("is a switch named by its label", () => {
    render(<Switch label="Airplane mode" />);
    const control = screen.getByRole("switch", { name: "Airplane mode" });
    expect(control).toHaveAttribute("aria-checked", "false");
  });

  it("fires onCheckedChange at once when Space is pressed, with no save step", async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Airplane mode" onCheckedChange={onCheckedChange} />);
    await userEvent.tab();
    expect(screen.getByRole("switch")).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard(" ");
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it("toggles once when its label is clicked", async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Airplane mode" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText("Airplane mode"));
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
    await userEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it("follows a controlled checked value", () => {
    const { rerender } = render(<Switch label="Wi-Fi" checked={false} />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    rerender(<Switch label="Wi-Fi" checked />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  });

  it("when disabled is 50 % opacity, keeps its label readable and is skipped by Tab", async () => {
    render(
      <>
        <Switch label="Managed by admin" disabled />
        <button type="button">Next</button>
      </>,
    );
    const control = screen.getByRole("switch", { name: "Managed by admin" });
    expect(control.className).toMatch(/disabled:opacity-\(--opacity-disabled\)/);
    expect(control.closest("label")).toHaveAttribute("data-disabled");
    expect(screen.getByText("Managed by admin")).toBeVisible();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it("links a description and sizes as sm (28 × 16) or md (36 × 20)", () => {
    const { rerender } = render(<Switch label="Product analytics" description="Off by default" />);
    expect(screen.getByRole("switch")).toHaveAccessibleDescription("Off by default");
    expect(screen.getByRole("switch").className).toMatch(/\bh-5 w-9\b/);
    rerender(<Switch label="Compact" size="sm" />);
    expect(screen.getByRole("switch").className).toMatch(/\bh-4 w-7\b/);
  });

  it("keeps a disabled switch's description inside a label tied to the disabled control", () => {
    render(
      <Switch
        label="Security alerts"
        description="Always on, to keep your account safe."
        disabled
      />,
    );
    const label = screen.getByText("Always on, to keep your account safe.").closest("label");
    // The label's for, or a native input inside it: either way checkers read its text as disabled.
    const control = label?.htmlFor
      ? document.getElementById(label.htmlFor)
      : label?.querySelector("input");
    expect(control).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Switch label="Airplane mode" defaultChecked />
        <Switch label="Managed by admin" disabled />
        <Switch aria-label="Compact" size="sm" />
        <Switch label="Product analytics" description="Off by default" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
