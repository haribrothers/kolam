import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  implementations,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  type SheetProps,
  SheetTitle,
  SheetTrigger,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

function Order(props: Partial<SheetProps>) {
  return (
    <Sheet {...props}>
      <SheetTrigger>View order</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Order #1042</SheetTitle>
          <SheetDescription>Placed today</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <label>
            Note
            <input />
          </label>
        </SheetBody>
        <SheetFooter>
          <SheetClose>Close order</SheetClose>
          <SheetClose variant="default">Mark as shipped</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

const sides = ["right", "left", "top", "bottom"] as const;
const sizes = [
  ["sm", "90"],
  ["md", "120"],
  ["lg", "160"],
] as const;

describe.each(eachPrimitive(implementations))("US-CMP-13 Sheet (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("opens a modal sheet named by its title, with focus inside", async () => {
    const user = userEvent.setup();
    renderIn(<Order />);
    await user.click(screen.getByRole("button", { name: "View order" }));
    const sheet = await screen.findByRole("dialog", { name: "Order #1042" });
    expect(sheet).toHaveAccessibleDescription("Placed today");
    await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
  });

  for (const side of sides) {
    for (const [size, scale] of sizes) {
      it(`slides from the ${side} at the ${size} size`, async () => {
        renderIn(<Order defaultOpen side={side} size={size} />);
        const sheet = await screen.findByRole("dialog");
        expect(sheet).toHaveAttribute("data-side", side);
        const classes = sheet.className.split(" ");
        const horizontal = side === "left" || side === "right";
        // 360, 480 or 640 px: the width from a side edge, the height from the top or bottom.
        expect(classes).toContain(horizontal ? `max-w-${scale}` : `h-${scale}`);
        const distance = "[var(--sheet-enter-distance,100%)]";
        const from = {
          right: `translate-x-${distance}`,
          left: `-translate-x-${distance}`,
          top: `-translate-y-${distance}`,
          bottom: `translate-y-${distance}`,
        }[side];
        expect(classes).toContain(`motion-safe:starting:${from}`);
        expect(classes).toContain(`motion-safe:data-ending-style:${from}`);
        expect(classes).toContain(horizontal ? "inset-y-0" : "inset-x-0");
      });
    }
  }

  it("slides at the slow duration, and fades quickly instead with reduced motion", async () => {
    renderIn(<Order defaultOpen />);
    const classes = (await screen.findByRole("dialog")).className.split(" ");
    expect(classes).toContain("duration-(--duration-slow)");
    expect(classes).toContain("motion-reduce:duration-(--duration-fast)");
    expect(classes).toContain("motion-reduce:starting:opacity-0");
    // The slide only happens when motion is allowed.
    const slides = classes.filter((c) => /translate-[xy]-\[var\(--sheet-enter-distance/.test(c));
    expect(slides.length).toBeGreaterThan(0);
    expect(slides.every((c) => c.startsWith("motion-safe:"))).toBe(true);
    const scrim = document.querySelector("[data-slot=sheet-backdrop]") as HTMLElement;
    expect(scrim.className).toMatch(/bg-scrim/);
  });

  it("wraps Tab from the last control to the first control inside the sheet", async () => {
    const user = userEvent.setup();
    renderIn(<Order />);
    await user.click(screen.getByRole("button", { name: "View order" }));
    const sheet = await screen.findByRole("dialog");
    const note = screen.getByRole("textbox", { name: "Note" });
    const close = screen.getByRole("button", { name: "Close" });
    const first = note;
    // The close button in the corner comes last in the tab order.
    close.focus();
    expect(close).toHaveFocus();
    await user.tab();
    await waitFor(() => expect(first).toHaveFocus());
    expect(sheet).toContainElement(first);
    await user.tab({ shift: true });
    await waitFor(() => expect(close).toHaveFocus());
  });

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderIn(<Order />);
    const trigger = screen.getByRole("button", { name: "View order" });
    await user.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes from the corner button and from SheetClose", async () => {
    const user = userEvent.setup();
    renderIn(<Order />);
    await user.click(screen.getByRole("button", { name: "View order" }));
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "View order" }));
    await user.click(await screen.findByRole("button", { name: "Mark as shipped" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Order />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "View order" }));
    await screen.findByRole("dialog");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
