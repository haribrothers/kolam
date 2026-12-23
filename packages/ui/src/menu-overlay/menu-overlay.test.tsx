import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { implementations } from "../dialog";
import { PrimitivesProvider } from "../primitives";
import { MenuOverlay, type MenuOverlayProps } from ".";

afterEach(() => observeScreen.reset());

const links = ["Stays", "Journeys", "Kitchen", "Journal"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
  links: [{ label: `All ${label.toLowerCase()}`, href: `#${label.toLowerCase()}-all` }],
}));
const show = (props: Partial<MenuOverlayProps> = {}) =>
  render(<MenuOverlay links={links} current="#stays" {...props} />);
const menu = () => screen.getByRole("button", { name: "Menu" });
const dialog = () => screen.getByRole("dialog", { name: "Main" });
const root = () => dialog().querySelector("[data-menu-screen]") as HTMLElement;
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe.each(Object.keys(implementations) as (keyof typeof implementations)[])(
  "US-MOT-53 MenuOverlay on %s",
  (primitives) => {
    it("opens a dialog that takes focus, keeps Tab inside and gives focus back to Menu", async () => {
      const user = userEvent.setup();
      render(
        <PrimitivesProvider value={primitives}>
          <MenuOverlay links={links} />
        </PrimitivesProvider>,
      );
      await user.click(menu());
      await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
      const close = within(dialog()).getByRole("button", { name: "Close menu" });
      act(() => within(dialog()).getByRole("link", { name: "Journal" }).focus());
      await user.tab();
      expect(close).toHaveFocus();
      await user.tab({ shift: true });
      expect(within(dialog()).getByRole("link", { name: "Journal" })).toHaveFocus();
      await user.keyboard("{Escape}");
      await gone();
      await waitFor(() => expect(menu()).toHaveFocus());
      await user.click(menu());
      await user.click(within(dialog()).getByRole("button", { name: "Close menu" }));
      await gone();
      await waitFor(() => expect(menu()).toHaveFocus());
    });
  },
);

describe("US-MOT-53 MenuOverlay", () => {
  it("brings the links in one after the other behind up to two panels, with small numbers", async () => {
    const user = userEvent.setup();
    show();
    await user.click(menu());
    expect(root().querySelectorAll("[data-menu-panel]")).toHaveLength(2);
    const rows = within(dialog()).getAllByRole("listitem");
    expect(rows.map((row) => row.style.getPropertyValue("--menu-nth"))).toEqual([
      "0",
      "1",
      "2",
      "3",
    ]);
    // The numbers are there to see, and not part of a link's name.
    expect(within(dialog()).getByText("02")).toHaveAttribute("aria-hidden", "true");
    expect(within(dialog()).getByRole("link", { name: "Stays" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("sweeps in from the other side, with one panel or none and without numbers", async () => {
    const user = userEvent.setup();
    show({ side: "start", panels: 1, numbers: false });
    await user.click(menu());
    expect(root()).toHaveAttribute("data-side", "start");
    expect(root().querySelectorAll("[data-menu-panel]")).toHaveLength(1);
    expect(within(dialog()).queryByText("01")).toBeNull();
  });

  it("leans each round tile its own way", async () => {
    const user = userEvent.setup();
    show({ style: "bubbles" });
    await user.click(menu());
    const leans = within(dialog())
      .getAllByRole("listitem")
      .map((tile) => tile.style.getPropertyValue("--menu-lean"));
    expect(new Set(leans).size).toBe(4);
  });

  it("opens the bar into up to three cards, each with its own links", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    show({ style: "cards", onPick });
    await user.click(menu());
    expect(within(dialog()).queryByRole("link", { name: "Journal" })).toBeNull();
    await user.click(within(dialog()).getByRole("link", { name: "All kitchen" }));
    expect(onPick).toHaveBeenCalledWith(links[2]?.links[0], expect.anything());
    await gone();
  });

  it("opens the cards when the bar is pointed at, and closes them when the pointer leaves", async () => {
    show({ style: "cards", openOn: "hover" });
    fireEvent.pointerEnter(menu().parentElement as Element, { pointerType: "mouse" });
    const place = await waitFor(() => root().querySelector("[data-menu-place]") as HTMLElement);
    fireEvent.pointerEnter(place);
    fireEvent.pointerLeave(place);
    await gone();
  });

  it("shows everything at once with reduced motion", async () => {
    systemReduces(true);
    const user = userEvent.setup();
    show();
    await user.click(menu());
    expect(root()).toHaveAttribute("data-still");
    expect(root().style.getPropertyValue("--menu-wait")).toBe("0ms");
    expect(root().className).toContain("group/menu");
  });

  it("is a nav with a label, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = show({ label: "Neem House" });
    expect(screen.getByRole("navigation", { name: "Neem House" })).toBeInTheDocument();
    expect(menu()).toHaveAttribute("aria-expanded", "false");
    expect((await axe(container)).violations).toEqual([]);
    await user.click(menu());
    const open = screen.getByRole("dialog", { name: "Neem House" });
    expect(within(open).getByRole("navigation", { name: "Neem House" })).toBeInTheDocument();
    expect((await axe(open)).violations).toEqual([]);
  });
});
