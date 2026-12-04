import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Stepper } from ".";

const setup = [{ label: "Account" }, { label: "Team" }, { label: "Theme" }];

const steps = () => screen.getAllByRole("listitem");
const indicator = (step: HTMLElement) =>
  step.querySelector("[data-slot=stepper-indicator]") as HTMLElement;

describe("US-CMP-20 Stepper", () => {
  it("is an ordered list named Progress by default", () => {
    render(<Stepper steps={setup} current={1} />);
    const list = screen.getByRole("list", { name: "Progress" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("on step 2 of 3, shows a check on step 1 and aria-current on step 2", () => {
    render(<Stepper aria-label="Workspace setup" steps={setup} current={1} />);
    const [account, team, theme] = steps() as [HTMLElement, HTMLElement, HTMLElement];
    expect(indicator(account).querySelector("svg")).not.toBeNull();
    expect(account).toHaveTextContent("Account, completed");
    expect(team).toHaveAttribute("aria-current", "step");
    expect(indicator(team)).toHaveTextContent("2");
    expect(account).not.toHaveAttribute("aria-current");
    expect(theme).not.toHaveAttribute("aria-current");
    expect(indicator(theme)).toHaveTextContent("3");
    expect(document.querySelectorAll("[aria-current=step]")).toHaveLength(1);
  });

  it("uses 24 px indicators in the primary colour for done and current steps", () => {
    render(<Stepper steps={setup} current={1} />);
    const [account, team, theme] = steps() as [HTMLElement, HTMLElement, HTMLElement];
    for (const step of [account, team, theme])
      expect(indicator(step).className).toMatch(/\bsize-6\b/);
    expect(indicator(account).className).toMatch(/\bbg-primary\b/);
    expect(indicator(team).className).toMatch(/\bborder-primary\b/);
    expect(indicator(theme).className).toMatch(/\bborder-border\b/);
    const connectors = document.querySelectorAll("[data-slot=stepper-connector]");
    expect(connectors).toHaveLength(2);
    expect(connectors[0]).toHaveAttribute("data-complete");
    expect(connectors[1]).not.toHaveAttribute("data-complete");
  });

  it('shows "!" in danger with the error text on a step with an error', () => {
    render(
      <Stepper
        orientation="vertical"
        steps={[
          { label: "Details", status: "error", description: "Add a billing address" },
          { label: "Payment" },
        ]}
      />,
    );
    const [details] = steps() as [HTMLElement];
    expect(indicator(details)).toHaveTextContent("!");
    expect(indicator(details).className).toMatch(/\btext-danger-text\b/);
    expect(indicator(details).className).toMatch(/\bbg-danger-soft\b/);
    const error = within(details).getByText("Add a billing address");
    expect(error.className).toMatch(/\btext-danger-text\b/);
    expect(details).toHaveTextContent("Details, has an error");
  });

  it("on a clickable stepper, completed steps are buttons and future steps are disabled", async () => {
    const user = userEvent.setup();
    const onStepClick = vi.fn();
    render(
      <>
        <button type="button">Before</button>
        <Stepper steps={setup} current={1} clickable onStepClick={onStepClick} />
        <button type="button">After</button>
      </>,
    );
    const account = screen.getByRole("button", { name: "Account, completed" });
    const team = screen.getByRole("button", { name: "Team" });
    const theme = screen.getByRole("button", { name: "Theme" });
    expect(account).toBeEnabled();
    expect(team).toHaveAttribute("aria-current", "step");
    expect(theme).toBeDisabled();

    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    expect(account).toHaveFocus();
    await user.tab();
    expect(team).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();

    await user.click(account);
    expect(onStepClick).toHaveBeenCalledWith(0);
    await user.click(theme);
    expect(onStepClick).toHaveBeenCalledTimes(1);
  });

  it("describes a clickable step with its description", () => {
    render(
      <Stepper
        clickable
        steps={[
          { label: "Details", status: "error", description: "Add a billing address" },
          { label: "Payment" },
        ]}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Details, has an error" }),
    ).toHaveAccessibleDescription("Add a billing address");
  });

  it("lays out horizontally or vertically", () => {
    const { rerender } = render(<Stepper steps={setup} current={0} />);
    expect(screen.getByRole("list")).toHaveAttribute("data-orientation", "horizontal");
    rerender(<Stepper steps={setup} current={0} orientation="vertical" />);
    expect(screen.getByRole("list")).toHaveAttribute("data-orientation", "vertical");
    expect(screen.getByRole("list").className).toMatch(/\bflex-col\b/);
  });

  it("takes each step's own status over the current index", () => {
    render(
      <Stepper
        steps={[
          { label: "Upload", status: "complete" },
          { label: "Map", status: "skipped" },
          { label: "Import", status: "current" },
        ]}
      />,
    );
    const [, map, importStep] = steps() as [HTMLElement, HTMLElement, HTMLElement];
    expect(map).toHaveAttribute("data-status", "skipped");
    expect(map).toHaveTextContent("Map, skipped");
    expect(importStep).toHaveAttribute("aria-current", "step");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Stepper aria-label="Setup" steps={setup} current={1} />
        <Stepper aria-label="Setup again" steps={setup} current={1} clickable />
        <Stepper
          aria-label="Checkout"
          orientation="vertical"
          steps={[
            { label: "Details", status: "complete" },
            { label: "Payment", status: "error", description: "Card was declined" },
            { label: "Review" },
          ]}
        />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
