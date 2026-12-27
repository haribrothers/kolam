import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { NavPill, type NavPillProps } from ".";
import { outline } from "./nav-pill.engine";

const links = ["Stays", "Journeys", "Kitchen", "Journal"].map((label) => ({
  label,
  href: `#${label.toLowerCase()}`,
}));

/** jsdom has no layout: each link is 100 px wide, in a row that starts at 0. */
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const item = this.closest("li");
    const index = item ? [...(item.parentElement?.children ?? [])].indexOf(item) : 0;
    return (
      item
        ? { left: index * 100, right: index * 100 + 100, top: 0, width: 100, height: 40 }
        : { left: 0, right: 400, top: 0, width: 400, height: 40 }
    ) as DOMRect;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

const show = (props: Partial<NavPillProps> = {}) => {
  render(<NavPill links={links} {...props} />);
  observeScreen.show(nav());
};
const nav = () => screen.getByRole("navigation");
const link = (name: string) => within(nav()).getByRole("link", { name });
const pill = () => nav().querySelector("[data-pill]") as HTMLElement;
/** The link the pill lies on, by its edges. */
const under = () => {
  const start = Number.parseFloat(pill().style.getPropertyValue("--indicator-start"));
  return links[Math.round(start / 100)]?.label;
};
const point = (name: string) => fireEvent.pointerOver(link(name), { pointerType: "mouse" });
const leave = () => fireEvent.pointerLeave(link("Stays").closest("ul") as Element);

describe("US-MOT-53 NavPill", () => {
  it("slides its pill to the link under the pointer, stretching as tabs do, and back to the current page", () => {
    show({ current: "#journeys" });
    act(() => observeScreen.show(nav()));
    expect(link("Journeys")).toHaveAttribute("aria-current", "page");
    expect(under()).toBe("Journeys");
    point("Journal");
    expect(under()).toBe("Journal");
    // The edge that goes first has a time of its own, which is what draws the pill out.
    expect(pill()).toHaveAttribute("data-animate");
    expect(pill().style.getPropertyValue("--indicator-start-time")).not.toBe(
      pill().style.getPropertyValue("--indicator-end-time"),
    );
    leave();
    expect(under()).toBe("Journeys");
    expect(link("Journeys")).toHaveAttribute("aria-current", "page");
  });

  it("follows keyboard focus, and goes back when focus leaves", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    await user.tab();
    expect(link("Journeys")).toHaveFocus();
    expect(under()).toBe("Journeys");
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(under()).toBe("Stays");
  });

  it("makes the link picked the current page, or leaves that to the app", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    show({ onPick });
    await user.click(link("Kitchen"));
    expect(onPick).toHaveBeenCalledWith(links[2], expect.anything());
    expect(link("Kitchen")).toHaveAttribute("aria-current", "page");
    expect(link("Stays")).not.toHaveAttribute("aria-current");
  });

  it("fills the link from below while its label rolls over, with a dot on the current page", () => {
    show({ style: "fill" });
    expect(link("Stays").querySelector("[data-here]")).toBeInTheDocument();
    expect(link("Kitchen").querySelector("[data-here]")).toBeNull();
    point("Kitchen");
    expect(link("Kitchen")).toHaveAttribute("data-lit");
    expect(link("Stays")).not.toHaveAttribute("data-lit");
    leave();
    expect(link("Kitchen")).not.toHaveAttribute("data-lit");
  });

  it("breaks into drops that flow to the link picked and join again, over words that stay text", async () => {
    show({ style: "gooey" });
    act(() => observeScreen.show(nav()));
    Object.defineProperties(pill(), {
      offsetWidth: { value: 400 },
      offsetHeight: { value: 40 },
    });
    await waitFor(() => expect(pill().style.clipPath).toContain("inset("));
    // A finger picks without pointing first, so the whole pill is still at the first link.
    fireEvent.click(link("Journal"));
    let most = 0;
    await waitFor(() => {
      most = Math.max(most, pill().style.clipPath.split("M").length - 1);
      expect(most).toBeGreaterThan(2);
    });
    await waitFor(() => expect(pill()).not.toHaveAttribute("data-flowing"), { timeout: 3000 });
    expect(pill().style.clipPath).toContain("300px");
    expect(link("Journal")).toHaveTextContent("Journal");
  });

  it("traces two shapes apart as two loops and close together as one", () => {
    const pair = (gap: number) => (x: number, y: number) =>
      Math.min(Math.hypot(x - 20, y - 20), Math.hypot(x - 20 - gap, y - 20)) - 10;
    const loops = (gap: number) => outline(pair(gap), [0, 0, 100, 40]).split("Z").length - 1;
    expect(loops(50)).toBe(2);
    expect(loops(12)).toBe(1);
  });

  it("jumps with reduced motion", () => {
    systemReduces(true);
    show();
    point("Journal");
    expect(under()).toBe("Journal");
    expect(pill()).not.toHaveAttribute("data-animate");
    expect(pill()).not.toHaveAttribute("data-moving");
  });

  it("is a nav with a label, whose copies of the words are hidden from screen readers", async () => {
    show({ label: "Banyan House" });
    expect(screen.getByRole("navigation", { name: "Banyan House" })).toBe(nav());
    expect(within(nav()).getAllByRole("link")).toHaveLength(4);
    expect(pill()).toHaveAttribute("aria-hidden", "true");
    expect((await axe(nav())).violations).toEqual([]);
  });

  it("takes its surface from the look's tokens, and a link can carry an icon", () => {
    const { rerender } = render(<NavPill links={links} />);
    expect(nav().className).toContain("--float-bg");
    rerender(<NavPill links={links} surface="solid" />);
    expect(nav().className).toContain("bg-surface");
    rerender(
      <NavPill
        surface="plain"
        links={[{ label: "Stays", href: "#stays", icon: <svg data-testid="mark" /> }]}
      />,
    );
    expect(nav().className).not.toContain("bg-surface");
    expect(within(link("Stays")).getByTestId("mark")).toBeInTheDocument();
  });

  it("turns into a Menu button with the same list where the links don't fit", async () => {
    const user = userEvent.setup();
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly tell: () => void) {}
        observe() {
          this.tell();
        }
        unobserve() {}
        disconnect() {}
      },
    );
    show();
    const menu = await screen.findByRole("button", { name: "Menu" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
    await user.click(menu);
    const list = document.getElementById(menu.getAttribute("aria-controls") ?? "") as HTMLElement;
    expect(
      within(list)
        .getAllByRole("link")
        .map((one) => one.textContent),
    ).toEqual(links.map(({ label }) => label));
    await user.keyboard("{Escape}");
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveFocus();
  });

  it("stays a row with collapse set to never", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    show({ collapse: "never" });
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });
});
