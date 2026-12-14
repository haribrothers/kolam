import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  implementations,
  Popover,
  PopoverClose,
  PopoverContent,
  type PopoverProps,
  PopoverTrigger,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => vi.restoreAllMocks());

function Share(props: Partial<PopoverProps>) {
  return (
    <Popover arrow {...props}>
      <PopoverTrigger>Share</PopoverTrigger>
      <PopoverContent aria-label="Share">
        <p>Anyone with the link can view</p>
        <label>
          Link
          <input readOnly defaultValue="kolam.dev/p/7c1" />
        </label>
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-14 Popover (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  for (const key of ["{Enter}", " "]) {
    it(`opens next to the trigger with ${key.trim() || "Space"}`, async () => {
      const user = userEvent.setup();
      renderIn(<Share />);
      const trigger = screen.getByRole("button", { name: "Share" });
      trigger.focus();
      await user.keyboard(key);
      const panel = await screen.findByRole("dialog", { name: "Share" });
      expect(panel).toHaveAttribute("data-side", "bottom");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      // Focus moves to the first control in the panel.
      await waitFor(() => expect(screen.getByRole("textbox", { name: "Link" })).toHaveFocus());
    });
  }

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderIn(<Share onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Share" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("lets Tab leave it for the control after the trigger, closing it", async () => {
    const user = userEvent.setup();
    renderIn(
      <>
        <Share />
        <button type="button">Next</button>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Link" })).toHaveFocus());
    await user.tab();
    await waitFor(() => expect(screen.getByRole("button", { name: "Done" })).toHaveFocus());
    await user.tab();
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes from PopoverClose", async () => {
    const user = userEvent.setup();
    renderIn(<Share />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    await user.click(await screen.findByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("opens on the side asked for, with an arrow when asked", async () => {
    const { unmount } = renderIn(<Share defaultOpen side="top" />);
    const panel = await screen.findByRole("dialog");
    expect(panel).toHaveAttribute("data-side", "top");
    expect(panel.querySelector("[data-slot=popover-arrow]")).not.toBeNull();
    unmount();
    renderIn(<Share defaultOpen arrow={false} />);
    const plain = await screen.findByRole("dialog");
    expect(plain.querySelector("[data-slot=popover-arrow]")).toBeNull();
  });

  it("is 200 to 360 px wide and enters with a fade, a 94 % scale and a 4 px slide", async () => {
    renderIn(<Share defaultOpen />);
    const classes = (await screen.findByRole("dialog")).className.split(" ");
    expect(classes).toContain("min-w-50");
    expect(classes).toContain("max-w-90");
    expect(classes).toContain("starting:opacity-0");
    expect(classes).toContain(
      "motion-safe:data-[side=bottom]:starting:[translate:0_calc(-1*var(--overlay-enter-y,4px))]",
    );
    expect(classes).toContain("motion-safe:starting:[scale:var(--overlay-enter-scale,0.94)]");
    expect(classes).toContain("duration-(--duration-base)");
  });

  it("warns in development when a popover is nested in another", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderIn(
      <Popover defaultOpen>
        <PopoverTrigger>Filters</PopoverTrigger>
        <PopoverContent aria-label="Filters">
          <Popover>
            <PopoverTrigger>More</PopoverTrigger>
            <PopoverContent aria-label="More">Nested</PopoverContent>
          </Popover>
        </PopoverContent>
      </Popover>,
    );
    await screen.findByRole("button", { name: "More" });
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/don't nest popovers/)),
    );
  });

  it("doesn't warn for side-by-side popovers", async () => {
    const warn = vi.spyOn(console, "warn");
    renderIn(
      <>
        <Share defaultOpen />
        <Popover>
          <PopoverTrigger>Filters</PopoverTrigger>
          <PopoverContent aria-label="Filters">Filters</PopoverContent>
        </Popover>
      </>,
    );
    await screen.findByRole("dialog");
    await act(async () => {});
    expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/nest/));
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Share />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByRole("dialog");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
