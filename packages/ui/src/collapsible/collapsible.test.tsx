import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
  implementations,
} from ".";

function Repos(props: Partial<CollapsibleProps>) {
  return (
    <Collapsible {...props}>
      <CollapsibleTrigger>3 starred repos</CollapsibleTrigger>
      <CollapsibleContent>
        <a href="#ui">kolam/ui</a>
      </CollapsibleContent>
    </Collapsible>
  );
}

function Controlled() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Repos open={open} onOpenChange={setOpen} />
      <output>{open ? "open" : "closed"}</output>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: "3 starred repos" });

describe.each(eachPrimitive(implementations))("US-CMP-28 Collapsible (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("sets aria-expanded to match the open state", async () => {
    const user = userEvent.setup();
    renderIn(<Repos />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "kolam/ui" })).toBeInTheDocument();
    const content = document.querySelector("[data-slot=collapsible-content]");
    expect(trigger()).toHaveAttribute("aria-controls", content?.id);
  });

  it("is open at first with defaultOpen", () => {
    renderIn(<Repos defaultOpen />);
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  for (const key of ["{Enter}", " "]) {
    it(`switches with ${key.trim() || "Space"}`, async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      renderIn(<Repos onOpenChange={onOpenChange} />);
      trigger().focus();
      await user.keyboard(key);
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      await user.keyboard(key);
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
    });
  }

  it("follows a controlled open state", async () => {
    const user = userEvent.setup();
    renderIn(<Controlled />);
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    await user.click(trigger());
    expect(screen.getByRole("status")).toHaveTextContent("closed");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("can't be opened while disabled", async () => {
    const user = userEvent.setup();
    renderIn(<Repos disabled />);
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("animates over --expand-duration, and only fades with reduced motion", () => {
    renderIn(<Repos defaultOpen />);
    const content = document.querySelector(
      "[data-slot=collapsible-motion], [data-slot=collapsible-content]:not(:has([data-slot=collapsible-motion]))",
    );
    expect(content?.className).toMatch(
      /duration-\[var\(--expand-duration,var\(--duration-base\)\)\]/,
    );
    expect(content?.className).toMatch(/motion-reduce:transition-opacity/);
    expect(content?.className).toMatch(/motion-reduce:duration-\(--duration-fast\)/);
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <>
        <Repos defaultOpen />
        <Collapsible>
          <CollapsibleTrigger aria-label="Show advanced" />
          <CollapsibleContent>Timeouts.</CollapsibleContent>
        </Collapsible>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
