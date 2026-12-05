import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { DropdownMenuItem } from "../dropdown-menu";
import { PrimitivesProvider } from "../primitives";
import { ButtonGroup, ButtonGroupMenu } from ".";

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

describe("ButtonGroup", () => {
  it("is a named group", () => {
    render(
      <ButtonGroup attached aria-label="Message actions">
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Snooze</Button>
        <Button variant="outline">Delete</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group", { name: "Message actions" });
    expect(group.querySelectorAll("button")).toHaveLength(3);
  });

  it("squares the inner corners when attached and spaces the buttons otherwise", () => {
    const { rerender } = render(<ButtonGroup attached aria-label="g" />);
    expect(screen.getByRole("group").className).toMatch(/\[&>\*\]:rounded-none/);
    rerender(<ButtonGroup aria-label="g" />);
    expect(screen.getByRole("group").className).toMatch(/gap-2/);
  });

  it("stacks vertically", () => {
    render(<ButtonGroup orientation="vertical" aria-label="Zoom" />);
    expect(screen.getByRole("group")).toHaveAttribute("data-orientation", "vertical");
    expect(screen.getByRole("group").className).toMatch(/flex-col/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ButtonGroup attached aria-label="Message actions">
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Snooze</Button>
      </ButtonGroup>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

function Publish({ onSchedule }: { onSchedule?: () => void }) {
  return (
    <ButtonGroup attached aria-label="Publish">
      <Button>Publish</Button>
      <ButtonGroupMenu label="More publish options">
        <DropdownMenuItem onClick={onSchedule} onSelect={onSchedule}>
          Schedule
        </DropdownMenuItem>
        <DropdownMenuItem>Save as draft</DropdownMenuItem>
      </ButtonGroupMenu>
    </ButtonGroup>
  );
}

// The split button's menu is the installed dropdown menu, on either primitive.
describe.each(eachPrimitive({ "base-ui": ButtonGroupMenu, radix: ButtonGroupMenu }))(
  "US-CMP-01 split ButtonGroup (%s menu)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("joins the action and the menu button in one group with square inner corners", () => {
      renderIn(<Publish />);
      const group = screen.getByRole("group", { name: "Publish" });
      const buttons = within(group).getAllByRole("button");
      expect(buttons.map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual([
        "Publish",
        "More publish options",
      ]);
      expect(buttons[1]?.parentElement).toBe(group);
      expect(group.className).toMatch(/\[&>\*\]:rounded-none/);
      expect(buttons[1]).toHaveAttribute("aria-haspopup", "menu");
    });

    for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
      it(`opens the menu with ${key.trim() || "Space"} and focuses its first item`, async () => {
        const user = userEvent.setup();
        renderIn(<Publish />);
        screen.getByRole("button", { name: "More publish options" }).focus();
        await user.keyboard(key);
        expect(await screen.findByRole("menu")).toBeInTheDocument();
        await waitFor(() =>
          expect(screen.getByRole("menuitem", { name: "Schedule" })).toHaveFocus(),
        );
      });
    }

    it("runs the chosen action and returns focus to the menu button", async () => {
      const user = userEvent.setup();
      const onSchedule = vi.fn();
      renderIn(<Publish onSchedule={onSchedule} />);
      const menuButton = screen.getByRole("button", { name: "More publish options" });
      menuButton.focus();
      await user.keyboard("{Enter}");
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Schedule" })).toHaveFocus());
      await user.keyboard("{Enter}");
      expect(onSchedule).toHaveBeenCalledOnce();
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      expect(menuButton).toHaveFocus();
    });

    it("has no axe violations, closed and open", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(<Publish />);
      expect((await axe(container)).violations).toEqual([]);
      await user.click(screen.getByRole("button", { name: "More publish options" }));
      await screen.findByRole("menu");
      await act(async () => {});
      const open = await axe(document.body, { rules: { region: { enabled: false } } });
      expect(open.violations).toEqual([]);
    });
  },
);
