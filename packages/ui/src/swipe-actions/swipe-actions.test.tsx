import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { implementations } from "../dropdown-menu";
import { PrimitivesProvider } from "../primitives";
import { SwipeActions } from ".";

afterEach(() => vi.unstubAllGlobals());

function List({ archive = vi.fn(), remove = vi.fn() }) {
  return (
    <SwipeActions
      moreLabel="More actions for Saffron Cafe"
      actions={[
        { label: "Delete", destructive: true, onSelect: remove },
        { label: "Archive", onSelect: archive },
      ]}
    >
      <span>Saffron Cafe</span>
    </SwipeActions>
  );
}

const row = () => document.querySelector("[data-slot=swipe-actions-row]") as HTMLElement;
const tray = () => row().previousElementSibling as HTMLElement;

/** A tray 160 px wide, as two actions lay out. */
function sized() {
  Object.defineProperty(tray(), "offsetWidth", { value: 160, configurable: true });
}

function swipe(dx: number, type = "touch") {
  fireEvent.pointerDown(row(), { pointerId: 1, pointerType: type, clientX: 300, clientY: 20 });
  fireEvent.pointerMove(row(), {
    pointerId: 1,
    pointerType: type,
    clientX: 300 + dx / 2,
    clientY: 21,
  });
  fireEvent.pointerMove(row(), { pointerId: 1, pointerType: type, clientX: 300 + dx, clientY: 22 });
  fireEvent.pointerUp(row(), { pointerId: 1, pointerType: type, clientX: 300 + dx, clientY: 22 });
}

describe.each(Object.keys(implementations))("US-MOT-40 SwipeActions (%s)", (primitive) => {
  const wrap = (ui: React.ReactElement) =>
    render(<PrimitivesProvider value={primitive as "base-ui"}>{ui}</PrimitivesProvider>);

  it("shows its actions when the row is swiped toward the start edge past 80 px on touch", () => {
    wrap(<List />);
    sized();
    expect(tray()).toHaveAttribute("aria-hidden", "true");
    swipe(-90);
    expect(row().style.transform).toBe("translateX(-160px)");
    expect(tray()).not.toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "Archive" })).toBeVisible();
  });

  it("springs back on a swipe shorter than 80 px, and ignores a mouse drag", () => {
    wrap(<List />);
    sized();
    swipe(-70);
    expect(row().style.transform).toBe("translateX(0px)");
    swipe(-120, "mouse");
    expect(row().style.transform).toBe("translateX(0px)");
    expect(tray()).toHaveAttribute("aria-hidden", "true");
  });

  it("puts the destructive action last, in danger", () => {
    wrap(<List />);
    const names = [...tray().querySelectorAll("button")].map((button) => button.textContent);
    expect(names).toEqual(["Archive", "Delete"]);
    expect(tray().querySelectorAll("button")[1]?.className).toContain("bg-danger");
  });

  it("always offers the same actions in a More actions menu for the keyboard and pointer", async () => {
    const archive = vi.fn();
    const user = userEvent.setup();
    wrap(<List archive={archive} />);
    const more = screen.getByRole("button", { name: "More actions for Saffron Cafe" });
    more.focus();
    await user.keyboard("{Enter}");
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Archive", "Delete"]);
    await act(async () => {
      await user.click(items[0] as HTMLElement);
    });
    expect(archive).toHaveBeenCalledTimes(1);
  });

  it("closes again on Escape", () => {
    wrap(<List />);
    sized();
    swipe(-100);
    fireEvent.keyDown(row(), { key: "Escape" });
    expect(row().style.transform).toBe("translateX(0px)");
  });
});
