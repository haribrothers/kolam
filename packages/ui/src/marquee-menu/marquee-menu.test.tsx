import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { MarqueeMenu, type MarqueeMenuProps } from ".";

const items = ["Stays", "Journeys", "Kitchen", "Journal"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
  image: `/${label.toLowerCase()}.webp`,
}));

/** jsdom has no layout: each row is 100 px high and 600 px wide, from the page's top left. */
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const row = this.closest("li");
    const index = row ? [...(row.parentElement?.children ?? [])].indexOf(row) : 0;
    const [top, bottom] = row ? [index * 100, index * 100 + 100] : [0, 400];
    return { left: 0, right: 600, top, bottom, width: 600, height: bottom - top } as DOMRect;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const show = (props: Partial<MarqueeMenuProps> = {}) => {
  render(<MarqueeMenu items={items} {...props} />);
  act(() => observeScreen.show(nav()));
};
const nav = () => screen.getByRole("navigation");
const link = (name: string) => within(nav()).getByRole("link", { name });
const sheet = () => nav().querySelector("[data-sheet]") as HTMLElement;
const strips = () =>
  [...sheet().querySelectorAll("[data-strip]")].map((strip) => strip.getAttribute("data-strip"));
/** The window's sides, from the corners of its outline. */
const sides = () => {
  const path = sheet().style.clipPath;
  const [left = 0, top = 0] = (/M\s*(\S+) (\S+?)\s*C/.exec(path) ?? []).slice(1).map(Number);
  const [right = 0, bottom = 0] = (/L\s*(\S+) (\S+?)\s*C/.exec(path) ?? []).slice(1).map(Number);
  return { left, top, right, bottom };
};
const move = (name: string, x: number, y: number, pointerType = "mouse") =>
  fireEvent.pointerMove(link(name), { clientX: x, clientY: y, pointerType });

describe("US-MOT-53 MarqueeMenu", () => {
  it("slides a row's strip in from the side the pointer came from, and runs it until it leaves", async () => {
    show();
    expect(strips()).toEqual([]);
    move("Journeys", 4, 150);
    await waitFor(() => expect(sides().right).toBeGreaterThan(50));
    // It grows from the left edge, already as high as the row.
    expect(sides()).toMatchObject({ left: 0, top: 100, bottom: 200 });
    await waitFor(() => expect(sides().right).toBe(600), { timeout: 3000 });
    expect(strips()).toEqual(["Journeys"]);
    expect(within(sheet()).getAllByText("Journeys").length).toBeGreaterThan(1);
    expect(sheet().querySelector("img")).toHaveAttribute("src", "/journeys.webp");
    fireEvent.pointerLeave(nav(), { clientX: 300, clientY: 500 });
    await waitFor(() => expect(strips()).toEqual([]), { timeout: 3000 });
    expect(sheet().style.clipPath).toBe("");
  });

  it("glides to the next row, drawn out between the two, instead of leaving", async () => {
    show({ stretch: 1 });
    move("Stays", 4, 50);
    await waitFor(() => expect(sides().right).toBe(600), { timeout: 3000 });
    move("Kitchen", 300, 250);
    let tallest = 0;
    await waitFor(
      () => {
        const { top, bottom } = sides();
        tallest = Math.max(tallest, bottom - top);
        expect(top).toBe(200);
      },
      { interval: 10, timeout: 4000 },
    );
    expect(tallest).toBeGreaterThan(110);
    await waitFor(() => expect(strips()).toEqual(["Kitchen"]));
  });

  it("slides in from the start edge on focus, and Enter follows the link", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn((_item, event) => event.preventDefault());
    show({ onPick });
    await user.tab();
    expect(link("Stays")).toHaveFocus();
    await waitFor(() => expect(sides().right).toBeGreaterThan(20));
    expect(sides().left).toBe(0);
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledWith(items[0], expect.anything());
  });

  it("shows its strip at once and still with reduced motion", () => {
    systemReduces(true);
    show();
    move("Kitchen", 4, 250);
    expect(sides()).toEqual({ left: 0, right: 600, top: 200, bottom: 300 });
    expect(sheet().querySelector("[data-slot=marquee]")).toHaveAttribute("data-still");
  });

  it("shows no strip for a finger, and none off screen", () => {
    show();
    move("Stays", 4, 50, "touch");
    expect(strips()).toEqual([]);
    move("Stays", 4, 50);
    expect(strips()).toEqual(["Stays"]);
    act(() => observeScreen.hide(nav()));
    expect(strips()).toEqual([]);
  });

  it("is a nav with a label, whose running copies are hidden", async () => {
    show({ label: "Neem House", current: "#journal" });
    move("Stays", 4, 50);
    expect(screen.getByRole("navigation", { name: "Neem House" })).toBe(nav());
    expect(within(nav()).getAllByRole("link")).toHaveLength(4);
    expect(link("Journal")).toHaveAttribute("aria-current", "page");
    expect(sheet()).toHaveAttribute("aria-hidden", "true");
    expect(sheet()).toHaveAttribute("inert");
    expect((await axe(nav())).violations).toEqual([]);
  });

  it("draws lines between the rows, or none", () => {
    const { rerender } = render(<MarqueeMenu items={items} />);
    expect(link("Stays").closest("ul")?.className).toContain("divide-y");
    rerender(<MarqueeMenu items={items} dividers={false} />);
    expect(link("Stays").closest("ul")?.className).not.toContain("divide-y");
  });
});
