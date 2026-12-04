import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { ButtonGroup } from ".";

describe("ButtonGroup", () => {
  it("is a named group", () => {
    render(
      <ButtonGroup attached aria-label="Message actions">
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Snooze</Button>
        <Button variant="outline">Delete</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group", { name: "Message actions" });
    expect(group.querySelectorAll("button")).toHaveLength(3);
  });

  it("squares the inner corners when attached and spaces the buttons otherwise", () => {
    const { rerender } = render(<ButtonGroup attached aria-label="g" />);
    expect(screen.getByRole("group").className).toMatch(/\[&>\*\]:rounded-none/);
    rerender(<ButtonGroup aria-label="g" />);
    expect(screen.getByRole("group").className).toMatch(/gap-2/);
  });

  it("stacks vertically", () => {
    render(<ButtonGroup orientation="vertical" aria-label="Zoom" />);
    expect(screen.getByRole("group")).toHaveAttribute("data-orientation", "vertical");
    expect(screen.getByRole("group").className).toMatch(/flex-col/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ButtonGroup attached aria-label="Message actions">
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Snooze</Button>
      </ButtonGroup>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
