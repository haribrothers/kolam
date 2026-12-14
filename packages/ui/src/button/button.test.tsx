import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from ".";

afterEach(() => vi.restoreAllMocks());

describe("Button", () => {
  it("is a button that runs onClick, typed button by default", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("uses each variant's tokens", () => {
    const { rerender } = render(<Button variant="destructive">Delete</Button>);
    expect(screen.getByRole("button").className).toMatch(/bg-danger\b/);
    expect(screen.getByRole("button").className).toMatch(/text-danger-foreground/);
    rerender(<Button variant="outline">Outline</Button>);
    expect(screen.getByRole("button").className).toMatch(
      /var\(--button-border-color,var\(--border-color-control,var\(--input\)\)\)/,
    );
  });

  it("shows the spinner, sets aria-busy and ignores clicks and Enter while loading", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("[data-slot=spinner]")).not.toBeNull();
    expect(button.firstElementChild?.getAttribute("data-slot")).toBe("spinner");
    await userEvent.click(button);
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("warns in development when an icon-only button has no label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Button size="icon">+</Button>);
    expect(warn).toHaveBeenCalledWith("Button: an icon-only button needs an aria-label.");
  });

  it("renders as another element with render, or as its child with asChild", () => {
    render(
      <>
        <Button render={<a href="/docs" />}>Docs</Button>
        <Button asChild variant="outline">
          <a href="/blog">Blog</a>
        </Button>
      </>,
    );
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("link", { name: "Docs" }).className).toMatch(/bg-primary/);
    expect(screen.getByRole("link", { name: "Blog" }).className).toMatch(
      /--button-border-width,var\(--border-width-control,1px\)/,
    );
  });

  it("passes its element to a ref, as popup triggers need", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Share</Button>);
    expect(ref.current).toBe(screen.getByRole("button", { name: "Share" }));
  });

  it("can be disabled", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Button>Save</Button>
        <Button size="icon" aria-label="Add">
          +
        </Button>
        <Button loading>Saving</Button>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
