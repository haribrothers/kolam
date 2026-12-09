import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from ".";

describe.each(eachPrimitive(implementations))("ToggleGroup (%s)", (name) => {
  function Group(props: Partial<ToggleGroupProps>) {
    return (
      <PrimitivesProvider value={name}>
        <ToggleGroup type="single" aria-label="Text style" {...props}>
          <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
          <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
          <ToggleGroupItem value="lifetime" disabled>
            Lifetime
          </ToggleGroupItem>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
        </ToggleGroup>
      </PrimitivesProvider>
    );
  }
  const item = (label: string) => screen.getByRole("button", { name: label });

  it("is a named group of toggle buttons with aria-pressed", () => {
    render(<Group defaultValue="bold" />);
    expect(screen.getByRole("group", { name: "Text style" })).toBeInTheDocument();
    expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
    expect(item("Italic")).toHaveAttribute("aria-pressed", "false");
  });

  it("in single mode turns the previous item off when another turns on", async () => {
    const onValueChange = vi.fn();
    render(<Group defaultValue="bold" onValueChange={onValueChange} />);
    await userEvent.click(item("Italic"));
    expect(item("Italic")).toHaveAttribute("aria-pressed", "true");
    expect(item("Bold")).toHaveAttribute("aria-pressed", "false");
    expect(onValueChange).toHaveBeenLastCalledWith("italic");
  });

  it("in single mode without required lets the pressed item turn off", async () => {
    const onValueChange = vi.fn();
    render(<Group defaultValue="bold" onValueChange={onValueChange} />);
    await userEvent.click(item("Bold"));
    expect(item("Bold")).toHaveAttribute("aria-pressed", "false");
    expect(onValueChange).toHaveBeenLastCalledWith("");
  });

  it("with required keeps the only pressed item on", async () => {
    const onValueChange = vi.fn();
    render(<Group defaultValue="bold" required onValueChange={onValueChange} />);
    await userEvent.click(item("Bold"));
    expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
    item("Bold").focus();
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{Enter}");
    expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("in multiple mode lets any number of items be on", async () => {
    const onValueChange = vi.fn();
    render(<Group type="multiple" defaultValue={["bold"]} onValueChange={onValueChange} />);
    await userEvent.click(item("Italic"));
    expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
    expect(item("Italic")).toHaveAttribute("aria-pressed", "true");
    expect(onValueChange).toHaveBeenLastCalledWith(["bold", "italic"]);
  });

  it("moves focus with the arrow keys, skipping disabled items, and switches with Space", async () => {
    render(<Group defaultValue="bold" />);
    await userEvent.tab();
    expect(item("Bold")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(item("Italic")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(item("List")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("Italic")).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(item("Italic")).toHaveAttribute("aria-pressed", "true");
    // One tab stop: Tab leaves the group.
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<Group value="bold" />);
    expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
    rerender(<Group value="list" />);
    expect(item("List")).toHaveAttribute("aria-pressed", "true");
    expect(item("Bold")).toHaveAttribute("aria-pressed", "false");
  });

  it("uses the bordered group by default and joined outlined items with variant outline", () => {
    const { rerender } = render(<Group />);
    expect(screen.getByRole("group").className).toMatch(
      /var\(--toggle-group-border-color,var\(--border-color-surface,var\(--border\)\)\)/,
    );
    expect(screen.getByRole("group").className).toMatch(/\[&>\*\]:rounded-badge/);
    rerender(<Group variant="outline" size="sm" />);
    expect(screen.getByRole("group").className).toMatch(/\[&>\*\]:rounded-none/);
    expect(item("Bold").className).toMatch(/var\(--border-color-control,var\(--input\)\)/);
    expect(item("Bold").className).toMatch(/h-control-sm/);
  });

  it("has no axe violations", async () => {
    const { container } = render(<Group defaultValue="bold" />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
