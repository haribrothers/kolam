import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  type AccordionProps,
  AccordionTrigger,
  implementations,
} from ".";

function Faq(props: Partial<AccordionProps>) {
  return (
    <Accordion type="single" {...props}>
      <AccordionItem value="free">
        <AccordionTrigger>Is it free?</AccordionTrigger>
        <AccordionContent>Yes, MIT licensed.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="radix">
        <AccordionTrigger>Can I use Radix?</AccordionTrigger>
        <AccordionContent>Yes, on every core component.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="audit" disabled>
        <AccordionTrigger>Audit log</AccordionTrigger>
        <AccordionContent>Team plan only.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="figma">
        <AccordionTrigger>Do I need Figma?</AccordionTrigger>
        <AccordionContent>No.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

const trigger = (name: string) => screen.getByRole("button", { name });

describe.each(eachPrimitive(implementations))("US-CMP-28 Accordion (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  for (const key of ["{Enter}", " "]) {
    it(`opens and closes the focused item with ${key.trim() || "Space"}`, async () => {
      const user = userEvent.setup();
      renderIn(<Faq />);
      trigger("Is it free?").focus();
      expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "false");
      await user.keyboard(key);
      expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("Yes, MIT licensed.")).toBeInTheDocument();
      await user.keyboard(key);
      expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "false");
    });
  }

  it("moves focus to the next and previous trigger with Down and Up, skipping disabled items", async () => {
    const user = userEvent.setup();
    renderIn(<Faq />);
    trigger("Is it free?").focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Can I use Radix?")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Do I need Figma?")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(trigger("Can I use Radix?")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(trigger("Is it free?")).toHaveFocus();
  });

  it("keeps one item open with type single", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Faq defaultValue="free" onValueChange={onValueChange} />);
    expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "true");
    await user.click(trigger("Can I use Radix?"));
    expect(trigger("Can I use Radix?")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).toHaveBeenLastCalledWith("radix");
  });

  it("keeps the open item open when single and not collapsible", async () => {
    const user = userEvent.setup();
    renderIn(<Faq defaultValue="free" collapsible={false} />);
    await user.click(trigger("Is it free?"));
    expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "true");
  });

  it("opens several items with type multiple and reports the list", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Faq type="multiple" onValueChange={onValueChange} />);
    await user.click(trigger("Is it free?"));
    await user.click(trigger("Can I use Radix?"));
    expect(trigger("Is it free?")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Can I use Radix?")).toHaveAttribute("aria-expanded", "true");
    expect(onValueChange).toHaveBeenLastCalledWith(["free", "radix"]);
  });

  it("follows a controlled value", () => {
    const { rerender } = renderIn(<Faq value="radix" />);
    expect(trigger("Can I use Radix?")).toHaveAttribute("aria-expanded", "true");
    rerender(
      <PrimitivesProvider value={primitive}>
        <Faq value="figma" />
      </PrimitivesProvider>,
    );
    expect(trigger("Can I use Radix?")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Do I need Figma?")).toHaveAttribute("aria-expanded", "true");
  });

  it("can't open a disabled item", async () => {
    const user = userEvent.setup();
    renderIn(<Faq />);
    await user.click(trigger("Audit log"));
    expect(trigger("Audit log")).toHaveAttribute("aria-expanded", "false");
  });

  it("animates height and opacity over --expand-duration, and only fades with reduced motion", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Faq />);
    await user.click(trigger("Is it free?"));
    const content = container.querySelector(
      "[data-slot=accordion-motion], [data-slot=accordion-content]:not(:has([data-slot=accordion-motion]))",
    );
    expect(content?.className).toMatch(
      /duration-\[var\(--expand-duration,var\(--duration-base\)\)\]/,
    );
    expect(content?.className).toMatch(/opacity/);
    expect(content?.className).toMatch(/motion-reduce:transition-opacity/);
    expect(content?.className).toMatch(/motion-reduce:duration-\(--duration-fast\)/);
  });

  it("is 40 px tall, 48 on touch screens", () => {
    renderIn(<Faq />);
    expect(trigger("Is it free?").className).toMatch(/\bmin-h-10\b/);
    expect(trigger("Is it free?").className).toMatch(/pointer-coarse:min-h-12/);
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(<Faq defaultValue="free" />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
