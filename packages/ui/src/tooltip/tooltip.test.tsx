import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { PrimitivesProvider } from "../primitives";
import { implementations, Tooltip } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

/** The visible tooltip. Radix also keeps a hidden copy for screen readers. */
const shown = (text: string) =>
  document.querySelector<HTMLElement>(`[data-slot=tooltip]`)?.textContent?.includes(text) ?? false;

function CopyLink() {
  return (
    <Tooltip content="Copy link">
      <Button size="icon" variant="outline" aria-label="Copy link">
        <svg aria-hidden="true" />
      </Button>
    </Tooltip>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-14 Tooltip (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("shows when the icon button gets keyboard focus, and Esc hides it", async () => {
    const user = userEvent.setup();
    renderIn(<CopyLink />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Copy link" })).toHaveFocus();
    await waitFor(() => expect(shown("Copy link")).toBe(true));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(shown("Copy link")).toBe(false));
    expect(screen.getByRole("button", { name: "Copy link" })).toHaveFocus();
  });

  it("shows on hover after the delay", async () => {
    const user = userEvent.setup();
    renderIn(<CopyLink />);
    await user.hover(screen.getByRole("button", { name: "Copy link" }));
    await wait(300);
    expect(shown("Copy link")).toBe(false);
    await wait(500);
    expect(shown("Copy link")).toBe(true);
  });

  it('shows "Ask an owner to publish" when a wrapped disabled button is hovered', async () => {
    const user = userEvent.setup();
    renderIn(
      <Tooltip content="Ask an owner to publish" delay={0}>
        <Button disabled>Publish</Button>
      </Tooltip>,
    );
    const publish = screen.getByRole("button", { name: "Publish" });
    expect(publish).toBeDisabled();
    const wrapper = publish.parentElement as HTMLElement;
    expect(wrapper).toHaveAttribute("data-slot", "tooltip-wrapper");
    await user.hover(wrapper);
    await waitFor(() => expect(shown("Ask an owner to publish")).toBe(true));
  });

  it("reaches a disabled button's tooltip from the keyboard", async () => {
    const user = userEvent.setup();
    renderIn(
      <Tooltip content="Ask an owner to publish">
        <Button disabled>Publish</Button>
      </Tooltip>,
    );
    await user.tab();
    await waitFor(() => expect(shown("Ask an owner to publish")).toBe(true));
  });

  it('shows a shortcut after the label: "Search ⌘K"', async () => {
    renderIn(
      <Tooltip content="Search" shortcut="⌘K" defaultOpen>
        <Button size="icon" variant="outline" aria-label="Search">
          <svg aria-hidden="true" />
        </Button>
      </Tooltip>,
    );
    await waitFor(() => expect(shown("Search")).toBe(true));
    const tooltip = document.querySelector("[data-slot=tooltip]") as HTMLElement;
    expect(tooltip.querySelector("kbd")).toHaveTextContent("⌘K");
  });

  it("uses the primary colours, at most 240 px wide, on the side asked for", async () => {
    renderIn(
      <Tooltip content="Delete" side="bottom" defaultOpen>
        <Button size="icon" variant="outline" aria-label="Delete">
          <svg aria-hidden="true" />
        </Button>
      </Tooltip>,
    );
    await waitFor(() => expect(shown("Delete")).toBe(true));
    const tooltip = document.querySelector("[data-slot=tooltip]") as HTMLElement;
    const classes = tooltip.className.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining(["bg-primary", "text-primary-foreground", "max-w-60"]),
    );
    expect(tooltip).toHaveAttribute("data-side", "bottom");
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<CopyLink />);
    expect((await axe(container)).violations).toEqual([]);
    await user.tab();
    await waitFor(() => expect(shown("Copy link")).toBe(true));
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
