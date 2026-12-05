import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSub } from "../dropdown-menu";
import { PrimitivesProvider } from "../primitives";
import { Slider } from "../slider";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../tabs";
import { Direction, implementations } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.getAnimations ??= () => [];
});
// jsdom has no layout; slider thumbs stay hidden until they can measure the track.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 200,
    bottom: 20,
    width: 200,
    height: 20,
    toJSON: () => ({}),
  });
});
afterEach(() => vi.restoreAllMocks());

describe.each(eachPrimitive(implementations))("US-CMP-30 Direction (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("sets dir on a wrapper that adds no box of its own", () => {
    const { container } = renderIn(
      <Direction dir="rtl">
        <p>مرحبا</p>
      </Direction>,
    );
    const wrapper = container.querySelector("[data-slot=direction]");
    expect(wrapper).toHaveAttribute("dir", "rtl");
    expect(wrapper?.className).toBe("contents");
    expect(screen.getByText("مرحبا").parentElement).toBe(wrapper);
  });

  it("keeps the caller's classes in place of the boxless default", () => {
    const { container } = renderIn(
      <Direction dir="ltr" className="flex gap-2">
        <p>Hello</p>
      </Direction>,
    );
    expect(container.querySelector("[data-slot=direction]")?.className).toBe("flex gap-2");
  });

  for (const [dir, increase] of [
    ["ltr", "{ArrowRight}"],
    ["rtl", "{ArrowLeft}"],
  ] as const) {
    it(`makes slider arrows follow the reading direction (${dir})`, async () => {
      const user = userEvent.setup();
      renderIn(
        <Direction dir={dir}>
          <Slider aria-label="Volume" defaultValue={[40]} />
        </Direction>,
      );
      await act(async () => {});
      const thumb = screen.getByRole("slider", { name: "Volume" });
      thumb.focus();
      await user.keyboard(increase);
      expect(thumb).toHaveAttribute("aria-valuenow", "41");
    });
  }

  for (const [dir, next] of [
    ["ltr", "{ArrowRight}"],
    ["rtl", "{ArrowLeft}"],
  ] as const) {
    it(`makes tab arrows follow the reading direction (${dir})`, async () => {
      const user = userEvent.setup();
      renderIn(
        <Direction dir={dir}>
          <Tabs defaultValue="overview">
            <TabsList aria-label="Project sections">
              <TabsTab value="overview">Overview</TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="settings">Settings</TabsTab>
            </TabsList>
            <TabsPanel value="overview">Overview</TabsPanel>
            <TabsPanel value="activity">Activity</TabsPanel>
            <TabsPanel value="settings">Settings</TabsPanel>
          </Tabs>
        </Direction>,
      );
      screen.getByRole("tab", { name: "Overview" }).focus();
      await user.keyboard(next);
      expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
      await user.keyboard(next === "{ArrowLeft}" ? "{ArrowRight}" : "{ArrowLeft}");
      expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    });
  }

  for (const [dir, open, close] of [
    ["ltr", "{ArrowRight}", "{ArrowLeft}"],
    ["rtl", "{ArrowLeft}", "{ArrowRight}"],
  ] as const) {
    it(`opens a submenu with the arrow towards the reading direction's end (${dir})`, async () => {
      const user = userEvent.setup();
      renderIn(
        <Direction dir={dir}>
          <DropdownMenu trigger={<Button>Options</Button>}>
            <DropdownMenuItem>Rename</DropdownMenuItem>
            <DropdownMenuSub label="Move to">
              <DropdownMenuItem>Inbox</DropdownMenuItem>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuSub>
          </DropdownMenu>
        </Direction>,
      );
      await user.click(screen.getByRole("button", { name: "Options" }));
      const moveTo = await screen.findByRole("menuitem", { name: "Move to" });
      moveTo.focus();
      await user.keyboard(close);
      expect(screen.queryByRole("menuitem", { name: "Inbox" })).toBeNull();
      await user.keyboard(open);
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Inbox" })).toHaveFocus());
      await user.keyboard(close);
      await waitFor(() => expect(moveTo).toHaveFocus());
    });
  }

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <Direction dir="rtl">
        <p lang="ar">آشا كومار · مالكة</p>
      </Direction>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
