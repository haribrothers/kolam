import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { systemReduces } from "../../test/effects";
import { ExpandingRow, type ExpandingRowProps } from ".";
import { expandingRowPresets } from "./presets";

const items = ["Cabin", "Pool", "Teak", "Cliff"].map((title) => ({
  src: `/${title}.webp`,
  alt: `The ${title} house`,
  title,
  text: "From ₹3,600 a night.",
  href: `#${title}`,
  action: `See ${title}`,
}));
const show = (props: Partial<ExpandingRowProps> = {}) =>
  render(<ExpandingRow items={items} label="Houses" {...props} />);
const panels = () => within(screen.getByRole("list", { name: "Houses" })).getAllByRole("listitem");
const open = () => panels().findIndex((panel) => panel.hasAttribute("data-open"));
const share = (panel: number) => Number(panels()[panel]?.style.getPropertyValue("--panel-share"));

describe("US-MOT-34 ExpandingRow", () => {
  it("opens the first panel to 52% of the row", () => {
    show();
    expect(open()).toBe(0);
    expect(share(0)).toBe(52);
    expect(share(0) + share(1) + share(2) + share(3)).toBeCloseTo(100);
    expect(screen.getByRole("button", { name: "Cabin" })).toHaveAttribute("aria-expanded", "true");
  });

  it("opens another panel at the start, as wide as expandTo says", () => {
    show({ defaultOpen: 2, expandTo: 70 });
    expect(open()).toBe(2);
    expect(share(2)).toBe(70);
  });

  it("widens the panel under the pointer and narrows the others", () => {
    const onChange = vi.fn();
    show({ onChange });
    fireEvent.pointerEnter(panels()[2] as HTMLElement, { pointerType: "mouse" });
    expect(open()).toBe(2);
    expect(share(0)).toBeCloseTo(16);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("waits for a click with trigger click, though focus still widens", async () => {
    show({ trigger: "click" });
    fireEvent.pointerEnter(panels()[2] as HTMLElement, { pointerType: "mouse" });
    expect(open()).toBe(0);
    await userEvent.click(screen.getByRole("button", { name: "Teak" }));
    expect(open()).toBe(2);
    act(() => screen.getByRole("button", { name: "Pool" }).focus());
    expect(open()).toBe(1);
  });

  it("widens each panel as Tab reaches it, with its link next", async () => {
    show();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Cabin" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "See Cabin" })).toHaveFocus();
    act(() => screen.getByRole("button", { name: "Pool" }).focus());
    expect(open()).toBe(1);
    expect(screen.getByRole("button", { name: "Cabin" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens with a tap, not with a finger that passes over", () => {
    show();
    fireEvent.pointerEnter(panels()[3] as HTMLElement, { pointerType: "touch" });
    expect(open()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Cliff" }));
    expect(open()).toBe(3);
  });

  it("slides each slim panel's picture away from the open one", () => {
    show({ defaultOpen: 1 });
    const shift = (panel: number) =>
      Number.parseFloat(
        panels()[panel]?.querySelector("img")?.style.getPropertyValue("--row-shift") ?? "",
      );
    expect(shift(0)).toBeLessThan(0);
    expect(shift(1)).toBe(0);
    expect(shift(2)).toBeGreaterThan(0);
  });

  it("labels the slim panels, unless that is off", () => {
    const { unmount } = show();
    expect(screen.getAllByText("Pool")).toHaveLength(2);
    unmount();
    show({ labels: false });
    expect(screen.getAllByText("Pool")).toHaveLength(1);
  });

  it("widens with no animation under reduced motion", () => {
    systemReduces(true);
    show();
    for (const panel of panels()) expect(panel.className).toContain("transition-none");
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(expandingRowPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as ExpandingRowProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
