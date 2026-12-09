import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

describe.each(eachPrimitive(implementations))("Toggle (%s)", (_name, Toggle) => {
  it("flips aria-pressed with Enter and Space while the name stays the same", async () => {
    const onPressedChange = vi.fn();
    render(
      <Toggle aria-label="Bold" onPressedChange={onPressedChange}>
        B
      </Toggle>,
    );
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard(" ");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
    expect(onPressedChange.mock.calls.map(([pressed]) => pressed)).toEqual([true, false]);
  });

  it("switches on click and follows a controlled pressed value", async () => {
    const { rerender } = render(<Toggle pressed={false}>Starred</Toggle>);
    const toggle = screen.getByRole("button", { name: "Starred" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    rerender(<Toggle pressed>Starred</Toggle>);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    // Controlled: the parent did not change the value, so it stays on.
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("uses the muted fill when on, and the outline and size variants", () => {
    render(
      <Toggle variant="outline" size="lg" defaultPressed>
        Starred
      </Toggle>,
    );
    const toggle = screen.getByRole("button", { name: "Starred" });
    expect(toggle.className).toMatch(/aria-pressed:bg-muted/);
    expect(toggle.className).toMatch(
      /var\(--toggle-border-color,var\(--border-color-control,var\(--input\)\)\)/,
    );
    expect(toggle.className).toMatch(/h-control-lg/);
    expect(toggle).toHaveAttribute("type", "button");
  });

  it("does nothing while disabled", async () => {
    render(
      <Toggle aria-label="Bold" disabled>
        B
      </Toggle>,
    );
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toBeDisabled();
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Toggle aria-label="Bold" defaultPressed>
          B
        </Toggle>
        <Toggle variant="outline">Starred</Toggle>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
