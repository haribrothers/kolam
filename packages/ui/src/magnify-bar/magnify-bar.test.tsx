import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { MagnifyBar, type MagnifyBarItem, type MagnifyBarProps } from ".";

const icon = <svg aria-hidden="true" viewBox="0 0 24 24" />;
const apps: MagnifyBarItem[] = [
  { label: "Mail", icon, badge: 3 },
  { label: "Diary", icon, active: true },
  { label: "Orders", icon },
  { label: "Photos", icon },
  { label: "Settings", icon },
];
const chapters: MagnifyBarItem[] = [
  { label: "Finding us", href: "#finding" },
  { label: "Breakfast", href: "#breakfast", active: true },
  { label: "The tides", href: "#tides" },
  { label: "Leaving", href: "#leaving" },
];

/** jsdom has no layout: each place is 48 px with 10 px between, from the bar's start. */
const place = (cell: HTMLElement) =>
  [...(cell.parentElement?.children ?? [])].indexOf(cell) * 58 + 8;
beforeEach(() => {
  for (const [name, value] of Object.entries({
    offsetWidth: () => 48,
    offsetHeight: () => 48,
    offsetLeft: place,
    offsetTop: place,
  }))
    vi.spyOn(HTMLElement.prototype, name as "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute("data-cell") ? value(this) : 0;
    });
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const root = () => document.querySelector("[data-slot=magnify-bar]") as HTMLElement;
const show = (props: Partial<MagnifyBarProps> = {}) => {
  render(<MagnifyBar items={apps} {...props} />);
  act(() => observeScreen.show(root()));
};
const cells = () => [...root().querySelectorAll<HTMLElement>("[data-cell]")];
/** How many times its size each icon is drawn. */
const sizes = () =>
  cells().map((cell) => {
    const face = cell.querySelector<HTMLElement>("[data-face]");
    return Number(/scale\((.+)\)/.exec(face?.style.transform ?? "")?.[1] ?? 1);
  });
const near = () => cells().map((cell) => Number(cell.style.getPropertyValue("--near") || 0));
const tip = () => document.querySelector("[data-slot=tooltip]");
/** Moves the pointer to the middle of the item with this number. */
const point = (item: number, across = true) => {
  const at = item * 58 + 32;
  fireEvent.pointerMove(root(), {
    clientX: across ? at : 0,
    clientY: across ? 0 : at,
    pointerType: "mouse",
  });
};
/** Long enough for the springs to have drawn something, had they been going to. */
const frames = () =>
  act(async () => {
    for (let i = 0; i < 6; i++) await new Promise((done) => requestAnimationFrame(done));
  });

describe("US-MOT-38 MagnifyBar", () => {
  it("grows the icon under the pointer to 1.6 times its size and its neighbours less, and names it", async () => {
    const user = userEvent.setup();
    show();
    point(2);
    await waitFor(() => expect(sizes()[2]).toBe(1.6), { timeout: 3000 });
    const [first = 0, second = 0, , fourth = 0] = sizes();
    expect(second).toBeGreaterThan(first);
    expect(second).toBeLessThan(1.6);
    expect(fourth).toBeCloseTo(second, 2);
    await user.hover(screen.getByRole("button", { name: "Orders" }));
    await waitFor(() => expect(tip()).toHaveTextContent("Orders"));
    fireEvent.pointerLeave(root());
    await waitFor(() => expect(sizes()).toEqual([1, 1, 1, 1, 1]), { timeout: 3000 });
  });

  it("makes room between neighbours by moving them, and keeps the bar's own size", async () => {
    show();
    const bar = screen.getByRole("toolbar");
    const before = bar.getAttribute("style");
    point(2);
    await waitFor(() => expect(sizes()[2]).toBe(1.6), { timeout: 3000 });
    const moved = cells().map((cell) =>
      Number(/translateX\((.+)px\)/.exec(cell.style.transform)?.[1] ?? 0),
    );
    // Each icon's edges, once grown: none of them overlap.
    const edges = moved.map((x, i) => {
      const half = 24 * (sizes()[i] ?? 1);
      return [i * 58 + 32 + x - half, i * 58 + 32 + x + half] as const;
    });
    for (let i = 1; i < edges.length; i++)
      expect((edges[i]?.[0] ?? 0) - (edges[i - 1]?.[1] ?? 0)).toBeCloseTo(10, 0);
    expect(bar.getAttribute("style")).toBe(before);
  });

  it("stands up when it is vertical, and follows the pointer down it", async () => {
    show({ orientation: "vertical" });
    expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
    point(1, false);
    await waitFor(() => expect(sizes()[1]).toBe(1.6), { timeout: 3000 });
    expect(cells()[2]?.style.transform).toMatch(/^translateY/);
  });

  it("moves along with the arrow keys, growing and naming the icon with focus", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    expect(screen.getByRole("button", { name: "Mail, 3 unread" })).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("button", { name: "Orders" })).toHaveFocus();
    await waitFor(() => expect(sizes()[2]).toBe(1.6), { timeout: 3000 });
    await waitFor(() => expect(tip()).toHaveTextContent("Orders"));
    await user.tab();
    await waitFor(() => expect(sizes()).toEqual([1, 1, 1, 1, 1]), { timeout: 3000 });
  });

  it("keeps icons their size on a touch screen, where they are at least 44 px", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      addEventListener() {},
      removeEventListener() {},
    }));
    show({ itemSize: 32 });
    point(2);
    await frames();
    expect(sizes()).toEqual([1, 1, 1, 1, 1]);
    expect(root().className).toContain("pointer-coarse:[--bar-least:var(--touch-min,44px)]");
    expect(root().style.getPropertyValue("--bar-item")).toBe("max(32px, var(--bar-least, 0px))");
  });

  it("doesn't grow or hop under reduced motion, and still shows its labels", async () => {
    systemReduces(true);
    const user = userEvent.setup();
    const hop = vi.fn();
    HTMLElement.prototype.animate = hop;
    show({ items: apps.map((app) => ({ ...app, onSelect: () => {} })) });
    point(2);
    await frames();
    expect(sizes()).toEqual([1, 1, 1, 1, 1]);
    await user.hover(screen.getByRole("button", { name: "Orders" }));
    await waitFor(() => expect(tip()).toHaveTextContent("Orders"));
    await user.click(screen.getByRole("button", { name: "Orders" }));
    expect(hop).not.toHaveBeenCalled();
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
  });

  it("says a badge in the item's name, marks what is open, and hops once for what it starts", async () => {
    const user = userEvent.setup();
    const hop = vi.fn();
    HTMLElement.prototype.animate = hop;
    const onSelect = vi.fn();
    show({ items: apps.map((app) => (app.label === "Orders" ? { ...app, onSelect } : app)) });
    expect(screen.getByRole("button", { name: "Mail, 3 unread" })).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: "Diary" })).toHaveAttribute("aria-current", "true");
    await user.click(screen.getByRole("button", { name: "Diary" }));
    expect(hop).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Orders" }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(hop).toHaveBeenCalledOnce();
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
  });

  it("is a list of links without icons, whose rows slide and darken near the pointer", async () => {
    show({ items: chapters, label: "Guest book", showIndex: true, shift: 30 });
    const list = within(screen.getByRole("navigation", { name: "Guest book" }));
    expect(list.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "01Finding us",
      "02Breakfast",
      "03The tides",
      "04Leaving",
    ]);
    // The number is only drawn: the link's name is the row's own words.
    expect(list.getByRole("link", { name: "Breakfast" })).toHaveAttribute("aria-current", "page");
    expect(root().style.getPropertyValue("--bar-shift")).toBe("30px");
    point(2, false);
    await waitFor(() => expect(near()[2]).toBe(1), { timeout: 3000 });
    const [far = 0, next = 0] = near();
    expect(next).toBeGreaterThan(far);
    expect(next).toBeLessThan(1);
    fireEvent.pointerLeave(root());
    await waitFor(() => expect(near()).toEqual([0, 0, 0, 0]), { timeout: 3000 });
  });

  it("has no accessibility violations", async () => {
    show();
    expect((await axe(root())).violations).toEqual([]);
  });
});
