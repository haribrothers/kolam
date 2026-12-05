import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { Alert } from ".";

const variants = [
  ["info", "New version available", "Kolam 1.4 adds the Gantt chart.", "info"],
  ["success", "Theme published", "Your team will see it next time.", "success"],
  ["warning", "2 seats left", "Your Team licence covers 10 people.", "warning"],
  ["danger", "Payment failed", "Check the card details and try again.", "danger"],
] as const;

describe("US-CMP-24 Alert", () => {
  it.each(variants)("shows the %s icon, title and description", (variant, title, text, token) => {
    const { container } = render(
      <Alert variant={variant} title={title}>
        {text}
      </Alert>,
    );
    const alert = container.querySelector("[data-slot=alert]") as HTMLElement;
    expect(alert.querySelector("[data-slot=alert-title]")).toHaveTextContent(title);
    expect(alert.querySelector("[data-slot=alert-description]")).toHaveTextContent(text);
    const icon = alert.querySelector("[data-slot=alert-icon]") as HTMLElement;
    expect(icon.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(icon.className).toContain(`text-${token}-text`);
    expect(alert.className).toContain(`bg-${token}-subtle`);
  });

  it("draws a different icon for each variant", () => {
    const shapes = variants.map(([variant]) => {
      const { container, unmount } = render(<Alert variant={variant} title="T" />);
      const markup = container.querySelector("[data-slot=alert-icon]")?.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(shapes).size).toBe(variants.length);
  });

  it('has no role="alert" when static; only urgent sets it', () => {
    const { container, rerender } = render(
      <Alert variant="danger" title="Payment failed">
        Check the card details and try again.
      </Alert>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(container.querySelector("[data-slot=alert]")).not.toHaveAttribute("role");
    rerender(
      <Alert variant="danger" urgent title="Payment failed">
        Check the card details and try again.
      </Alert>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed");
  });

  it("makes the action a normal Tab stop", async () => {
    render(
      <>
        <button type="button">Before</button>
        <Alert
          variant="warning"
          title="2 seats left"
          action={<Button size="sm">Manage seats</Button>}
        >
          Your Team licence covers 10 people.
        </Alert>
        <button type="button">After</button>
      </>,
    );
    screen.getByRole("button", { name: "Before" }).focus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Manage seats" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("calls onDismiss from its Dismiss button", async () => {
    const onDismiss = vi.fn();
    render(<Alert title="Payment failed" onDismiss={onDismiss} />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        {variants.map(([variant, title, text]) => (
          <Alert key={variant} variant={variant} title={title} onDismiss={() => {}}>
            {text}
          </Alert>
        ))}
        <Alert urgent variant="danger" title="Payment failed" action={<Button>Retry</Button>} />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
