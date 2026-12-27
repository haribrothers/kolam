import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { HelixGallery, type HelixGalleryProps } from ".";
import { helixGalleryPresets } from "./presets";

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

const items = ["Hills", "Tram", "Fern", "Shore", "Pool", "Cliffs"].map((alt) => ({
  src: `/${alt}.webp`,
  alt,
  caption: `${alt} at noon`,
}));
const show = (props: Partial<HelixGalleryProps> = {}) =>
  render(<HelixGallery items={items} label="Walks" {...props} />);
const helix = () => screen.getByRole("region", { name: "Walks" });
const stage = () => screen.getByRole("group", { name: "Cards" });
const cards = () => [...helix().querySelectorAll<HTMLElement>("[data-card]")];
const front = () => helix().querySelector("[data-front] img")?.getAttribute("src");
/** Where a card stands: right, down, toward the viewer, and how much it is enlarged. */
const placeOf = (card: HTMLElement | undefined) => {
  const [x = 0, y = 0, z = 0] = (
    /translate3d\(([^)]+)\)/.exec(card?.style.transform ?? "")?.[1] ?? ""
  )
    .split(",")
    .map(Number.parseFloat);
  return { x, y, z, scale: Number(/scale\(([^)]+)\)/.exec(card?.style.transform ?? "")?.[1]) };
};

describe("US-MOT-44 HelixGallery", () => {
  it("stands its cards on a spiral in CSS 3D, the nearest the largest and the back ones behind it", () => {
    systemReduces(true);
    show({ perTurn: 8, rise: 56, radius: 200 });
    const [first, second] = cards();
    expect(placeOf(first)).toEqual({ x: 0, y: 0, z: 0, scale: 1.25 });
    expect(placeOf(second).x).toBeCloseTo(141.42, 1);
    expect(placeOf(second).y).toBe(56);
    expect(placeOf(second).z).toBeLessThan(0);
    expect(placeOf(second).scale).toBe(1);
    // Half a turn on it is right at the back.
    expect(placeOf(cards()[4]).z).toBeCloseTo(-400);
    expect(helix().querySelector("canvas")).toBeNull();
  });

  it("fades and blurs the cards near the top and the bottom", () => {
    systemReduces(true);
    show({ edgeBlur: 6 });
    const near = cards().filter((card) => card.style.visibility === "visible");
    const by = near.sort((a, b) => Math.abs(placeOf(a).y) - Math.abs(placeOf(b).y));
    expect(by[0]?.style.filter).toBe("none");
    expect(Number(by[0]?.style.opacity)).toBe(1);
    expect(by.at(-1)?.style.filter).toMatch(/^blur\([\d.]+px\)$/);
    expect(Number(by.at(-1)?.style.opacity)).toBeLessThan(0.6);
  });

  it("moves a card at a time with Previous, Next and the keys, and announces the card", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    show({ onChange });
    await user.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("/Tram.webp");
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByText("2 of 6: Tram")).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    expect(front()).toBe("/Cliffs.webp");
    act(() => stage().focus());
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(front()).toBe("/Tram.webp");
    await user.keyboard("{ArrowUp}");
    expect(front()).toBe("/Hills.webp");
    await user.keyboard("{End}");
    expect(front()).toBe("/Cliffs.webp");
  });

  it("has its label and a plain list of its pictures, with the spiral itself hidden", async () => {
    const { container } = show();
    const list = within(helix()).getByRole("list");
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(items.map(({ alt, caption }) => `${alt}, ${caption}`));
    expect(cards()[0]?.closest("[aria-hidden=true]")).not.toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("moves by itself, and waits under the pointer, with focus, off screen and with Pause", () => {
    show();
    expect(helix()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.show(helix()));
    expect(helix()).toHaveAttribute("data-playing");
    fireEvent.pointerEnter(stage(), { pointerType: "mouse" });
    expect(helix()).not.toHaveAttribute("data-playing");
    fireEvent.pointerLeave(stage());
    act(() => observeScreen.hideTab());
    expect(helix()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.showTab());
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(helix()).not.toHaveAttribute("data-playing");
    expect(screen.getByRole("button", { name: "Play" })).toBeVisible();
  });

  it.each([
    ["self", true, false],
    ["drag", false, true],
    ["scroll", false, false],
    ["all", true, true],
  ] as const)("with move %s, moves by itself: %s, by dragging: %s", (move, plays, drags) => {
    show({ move });
    expect(screen.queryByRole("button", { name: "Pause" }) !== null).toBe(plays);
    const at = (x: number) => ({ pointerId: 1, pointerType: "touch", clientX: x, clientY: 200 });
    fireEvent.pointerDown(stage(), at(300));
    for (const x of [280, 220, 140]) fireEvent.pointerMove(stage(), at(x));
    fireEvent.pointerUp(stage(), at(140));
    expect(front() !== "/Hills.webp").toBe(drags);
    // A finger that goes up or down still scrolls the page.
    expect(stage().className).toContain("touch-pan-y");
  });

  it("moves with the scroll of the page, and lands on a card when that stops", () => {
    vi.useFakeTimers();
    show({ move: "scroll" });
    act(() => observeScreen.show(helix()));
    act(() => vi.advanceTimersByTime(3000));
    vi.stubGlobal("scrollY", 90);
    fireEvent.scroll(window);
    act(() => vi.advanceTimersByTime(3000));
    expect(front()).toBe("/Tram.webp");
    // The page moved it, not a person who asked for a card, so nothing is read out.
    expect(helix().querySelector("[aria-live]")).toBeEmptyDOMElement();
    act(() => observeScreen.hide(helix()));
    vi.stubGlobal("scrollY", 900);
    fireEvent.scroll(window);
    act(() => vi.advanceTimersByTime(3000));
    expect(front()).toBe("/Tram.webp");
  });

  it("stands still with reduced motion, where the buttons still change the card", () => {
    systemReduces(true);
    show({ move: "all" });
    act(() => observeScreen.show(helix()));
    expect(helix()).toHaveAttribute("data-still");
    expect(helix()).not.toHaveAttribute("data-playing");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("/Tram.webp");
    expect(placeOf(cards()[1])).toMatchObject({ x: 0, y: 0 });
  });

  it("turns the other way in right-to-left text", () => {
    systemReduces(true);
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <HelixGallery items={items} label="Walks" />
      </div>,
    );
    expect(placeOf(cards()[1]).x).toBeLessThan(0);
  });

  it("winds a kolam line round a dot between each two cards", () => {
    show({ line: true });
    const paths = [...helix().querySelectorAll("svg g path")];
    expect(paths).toHaveLength(6);
    expect(paths.every((path) => path.getAttribute("d")?.startsWith("M"))).toBe(true);
    expect(helix().querySelectorAll("svg linearGradient")).toHaveLength(2);
  });

  it("offers presets that each change the spiral, and lets a prop win over them", () => {
    systemReduces(true);
    const looks = (Object.keys(helixGalleryPresets) as (keyof typeof helixGalleryPresets)[]).map(
      (preset) => {
        const { unmount } = show({ preset });
        const look = cards()[1]?.getAttribute("style");
        unmount();
        return look;
      },
    );
    expect(new Set(looks).size).toBe(4);
    show({ preset: "wide-well", cardWidth: 100 });
    expect(cards()[0]?.style.width).toBe("100px");
  });
});
