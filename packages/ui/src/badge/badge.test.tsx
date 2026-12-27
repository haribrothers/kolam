import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Badge } from ".";

describe("US-CMP-21 Badge", () => {
  it.each([
    ["success", "Paid", /bg-success-subtle/, /text-success-text/],
    ["warning", "Due soon", /bg-warning-subtle/, /text-warning-text/],
    ["danger", "Overdue", /bg-danger-subtle/, /text-danger-text/],
  ] as const)("shows the word with the %s colour", (variant, word, background, text) => {
    render(<Badge variant={variant}>{word}</Badge>);
    const badge = screen.getByText(word).closest("[data-slot=badge]") as HTMLElement;
    expect(badge).toHaveTextContent(word);
    expect(badge).toBeVisible();
    expect(badge.className).toMatch(background);
    expect(badge.className).toMatch(text);
  });

  it("calls onRemove from its Remove button", async () => {
    const onRemove = vi.fn();
    render(
      <Badge variant="secondary" onRemove={onRemove}>
        react
      </Badge>,
    );
    const remove = screen.getByRole("button", { name: "Remove react" });
    await userEvent.click(remove);
    expect(onRemove).toHaveBeenCalledOnce();
    remove.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onRemove).toHaveBeenCalledTimes(3);
  });

  it("is not focusable unless it is removable", async () => {
    render(
      <>
        <Badge>New</Badge>
        <Badge dot variant="success">
          Live
        </Badge>
      </>,
    );
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws the dot in the badge's colour and keeps the word", () => {
    render(
      <Badge dot variant="warning">
        Paused
      </Badge>,
    );
    const badge = screen.getByText("Paused").closest("[data-slot=badge]") as HTMLElement;
    const dot = badge.querySelector("[data-slot=badge-dot]");
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot?.className).toMatch(/bg-current/);
  });

  it("is 18 px at sm and 20 px at md", () => {
    const { rerender } = render(<Badge size="sm">12</Badge>);
    const badge = () => screen.getByText("12").closest("[data-slot=badge]") as HTMLElement;
    expect(badge().className).toMatch(/\bh-4\.5\b/);
    rerender(<Badge>12</Badge>);
    expect(badge().className).toMatch(/\bh-5\b/);
  });

  it("cuts a long label short with truncate, and keeps the whole of it in reach", () => {
    const { rerender } = render(<Badge truncate>components/customers/columns.tsx</Badge>);
    const badge = () =>
      screen.getByText("components/customers/columns.tsx").closest("[data-slot=badge]");
    expect(badge()).toHaveAttribute("title", "components/customers/columns.tsx");
    expect(badge()?.className).toMatch(/\bmin-w-0\b/);
    rerender(<Badge>components/customers/columns.tsx</Badge>);
    expect(badge()).not.toHaveAttribute("title");
    expect(badge()?.className).not.toMatch(/\bmin-w-0\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Badge>New</Badge>
        <Badge variant="success">Paid</Badge>
        <Badge variant="warning" dot>
          Paused
        </Badge>
        <Badge variant="secondary" onRemove={() => {}}>
          react
        </Badge>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
