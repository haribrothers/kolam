import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { EmptyState } from ".";

const text = (container: HTMLElement, slot: string) =>
  container.querySelector(`[data-slot=empty-state-${slot}]`)?.textContent;

describe("US-CMP-26 EmptyState", () => {
  it("shows the first-use title, description and New invoice", () => {
    const { container } = render(
      <EmptyState
        variant="first-use"
        title="No invoices yet"
        description="Create one, or import from a spreadsheet."
        action={<Button>New invoice</Button>}
      />,
    );
    expect(text(container, "title")).toBe("No invoices yet");
    expect(text(container, "description")).toBe("Create one, or import from a spreadsheet.");
    expect(screen.getByRole("button", { name: "New invoice" })).toBeVisible();
  });

  it('shows No matches for "zebra" with Clear filters for the no-results variant', () => {
    const query = "zebra";
    const { container } = render(
      <EmptyState
        variant="no-results"
        title={`No matches for "${query}"`}
        description="Try fewer filters or another word."
        action={<Button variant="outline">Clear filters</Button>}
      />,
    );
    expect(text(container, "title")).toBe('No matches for "zebra"');
    expect(text(container, "description")).toBe("Try fewer filters or another word.");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });

  it("shows Couldn't load members with Retry for the error variant", () => {
    const { container } = render(
      <EmptyState
        variant="error"
        title="Couldn't load members"
        description="Check your connection and try again."
        action={<Button variant="outline">Retry</Button>}
      />,
    );
    expect(text(container, "title")).toBe("Couldn't load members");
    expect(text(container, "description")).toBe("Check your connection and try again.");
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("shows who to ask for the no-access variant", () => {
    const { container } = render(
      <EmptyState
        variant="no-access"
        title="Only owners can see billing"
        description="Ask Asha Kumar for access."
      />,
    );
    expect(text(container, "title")).toBe("Only owners can see billing");
    expect(text(container, "description")).toBe("Ask Asha Kumar for access.");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws a different icon for each variant, or the one given", () => {
    const icons = (["first-use", "no-results", "error", "no-access"] as const).map((variant) => {
      const { container, unmount } = render(<EmptyState variant={variant} title="Empty" />);
      const markup = container.querySelector("[data-slot=empty-state-icon]")?.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(icons).size).toBe(4);
    const { container } = render(<EmptyState title="Empty" icon={<svg data-testid="own" />} />);
    expect(
      container.querySelector("[data-slot=empty-state-icon] [data-testid=own]"),
    ).not.toBeNull();
  });

  it.each(["first-use", "no-results", "error"] as const)(
    "makes the main action the first Tab stop (%s)",
    async (variant) => {
      render(
        <>
          <EmptyState variant={variant} title="Empty" action={<Button>Main action</Button>}>
            <Button variant="ghost">Secondary</Button>
          </EmptyState>
          <button type="button">After</button>
        </>,
      );
      await userEvent.tab();
      expect(screen.getByRole("button", { name: "Main action" })).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole("button", { name: "Secondary" })).toHaveFocus();
    },
  );

  it("is centred and at most 360 px wide, in the muted tokens", () => {
    const { container } = render(<EmptyState title="Empty" />);
    const root = container.querySelector("[data-slot=empty-state]") as HTMLElement;
    expect(root.className).toMatch(/\bmax-w-90\b/);
    expect(root.className).toMatch(/\btext-center\b/);
    const icon = container.querySelector("[data-slot=empty-state-icon]") as HTMLElement;
    expect(icon.className).toMatch(/\bbg-muted\b/);
    expect(icon.className).toMatch(/\btext-muted-foreground\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <EmptyState
        title="No invoices yet"
        description="Create one, or import from a spreadsheet."
        action={<Button>New invoice</Button>}
      />,
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it("makes the title a heading only when given a level, and takes a button in its description", () => {
    const { rerender } = render(<EmptyState title="No invoices yet" />);
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(
      <EmptyState
        title="This page wandered off"
        headingLevel={1}
        description={
          <>
            Start from <button type="button">home</button>.
          </>
        }
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page wandered off");
    expect(screen.getByRole("button", { name: "home" })).toBeVisible();
  });
});
