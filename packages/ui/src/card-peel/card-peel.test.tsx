import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { CardPeel, type CardPeelProps } from ".";
import { createHand } from "./card-peel.engine";

afterEach(() => observeScreen.reset());

const show = (props: Partial<CardPeelProps> = {}) =>
  render(
    <CardPeel under={<a href="#offer">20% off</a>} {...props}>
      <p>First flush</p>
    </CardPeel>,
  );
const root = () => document.querySelector("[data-slot=card-peel]") as HTMLElement;
const offer = () => document.querySelector("a")?.parentElement as HTMLElement;
const peeled = () => root().hasAttribute("data-peeled");
const button = () => root().querySelector("[data-peel]") as HTMLElement;

describe("US-MOT-51 CardPeel", () => {
  it("peels while the pointer is over it and flattens when it leaves", () => {
    show();
    expect(peeled()).toBe(false);
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    expect(peeled()).toBe(true);
    fireEvent.pointerLeave(root());
    expect(peeled()).toBe(false);
  });

  it("peels on focus, and what lies under it is in the accessibility tree only then", async () => {
    show();
    expect(offer()).toHaveAttribute("inert");
    expect(screen.queryByRole("link")).toBeNull();
    await userEvent.tab();
    expect(button()).toHaveFocus();
    expect(offer()).not.toHaveAttribute("inert");
    expect(screen.getByRole("link", { name: "20% off" })).toBeInTheDocument();
    // The offer comes next in the Tab order, and the corner stays up for it.
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "20% off" })).toHaveFocus();
    expect(peeled()).toBe(true);
    await userEvent.tab();
    expect(peeled()).toBe(false);
  });

  it("stays peeled from one press of its Peel button to the next", async () => {
    const user = userEvent.setup();
    show();
    await user.click(button());
    fireEvent.pointerLeave(root());
    act(() => button().blur());
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(peeled()).toBe(true);
    await user.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(peeled()).toBe(false);
  });

  it("stays peeled from one tap on the card to the next", () => {
    show();
    const tap = () => {
      fireEvent.pointerEnter(root(), { pointerType: "touch" });
      fireEvent.click(screen.getByText("First flush"));
      fireEvent.pointerLeave(root(), { pointerType: "touch" });
    };
    tap();
    expect(peeled()).toBe(true);
    tap();
    expect(peeled()).toBe(false);
  });

  it("keeps the corner between 32 and 160 px", () => {
    show({ size: 400 });
    expect(root().style.getPropertyValue("--k-size")).toBe("160px");
  });

  it("is peeled or flat at once under reduced motion", () => {
    systemReduces(true);
    show();
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    expect(peeled()).toBe(true);
    expect(root()).toHaveAttribute("data-still");
    const moving = [...root().querySelectorAll("[class*='--k-time']")];
    expect(moving.length).toBeGreaterThan(0);
    for (const one of moving)
      expect(one.className).toContain("group-data-still/peel:transition-none");
  });

  it("turns the shading off in high contrast", () => {
    show();
    const shades = [...root().querySelectorAll<HTMLElement>("*")].filter((one) =>
      one.style.backgroundImage.includes("gradient"),
    );
    expect(shades.length).toBeGreaterThan(0);
    for (const shade of shades) expect(shade.className).toContain("contrast-more:hidden");
  });

  it("peels a sticker from the side the pointer enters", () => {
    show({ shape: "sticker", image: "/mango.svg", alt: "Ratnagiri Alphonso" });
    const sticker = screen.getByRole("button", { name: "Peel: Ratnagiri Alphonso" });
    sticker.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    const clip = () => (sticker.firstElementChild as HTMLElement).style.clipPath;
    fireEvent.pointerEnter(sticker, { clientX: 2, clientY: 100, pointerType: "mouse" });
    expect(clip()).toBe("inset(-2rem -2rem -2rem 64px)");
    fireEvent.pointerLeave(sticker);
    fireEvent.pointerEnter(sticker, { clientX: 100, clientY: 2, pointerType: "mouse" });
    expect(clip()).toBe("inset(64px -2rem -2rem)");
  });

  /** A sticker 100 px wide in a box of 500 by 300. */
  function hand(still = false) {
    const [box, sticker] = [document.createElement("div"), document.createElement("button")];
    Object.defineProperties(box, { clientWidth: { value: 500 }, clientHeight: { value: 300 } });
    for (const key of ["offsetWidth", "offsetHeight"])
      Object.defineProperty(sticker, key, { value: 100 });
    sticker.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    const at = () => {
      const [x = 0, y = 0, turn = 0] = [...sticker.style.transform.matchAll(/-?[\d.]+/g)].map(
        Number,
      );
      return { x, y, turn };
    };
    return { ...createHand(box, sticker, still), at };
  }

  it("follows the hand, swings from where it is held, and settles inside its box when thrown", async () => {
    const pull = hand();
    pull.take(90, 10, 0);
    pull.move(120, 10, 16);
    pull.move(160, 10, 32);
    await waitFor(() => expect(pull.at().x).toBeGreaterThan(40));
    // Held by its right end, its weight turns it.
    expect(Math.abs(pull.at().turn)).toBeGreaterThan(1);
    pull.move(260, 10, 48);
    pull.drop(50);
    await waitFor(() => expect(pull.at().x).toBeGreaterThan(150));
    await act(() => new Promise((done) => setTimeout(done, 1200)));
    expect(Math.abs(pull.at().x)).toBeLessThanOrEqual(200);
    pull.stop();
  });

  it("is moved by the arrow keys too, never out of its box", () => {
    const pull = hand(true);
    pull.nudge(48, 0);
    expect(pull.at().x).toBe(48);
    for (let press = 0; press < 9; press++) pull.nudge(48, 16);
    expect(pull.at()).toMatchObject({ x: 200, y: 100 });
  });

  it("has no accessibility problems", async () => {
    const { container, unmount } = show();
    expect((await axe(container)).violations).toEqual([]);
    unmount();
    const sticker = show({ shape: "sticker", grab: true, image: "/mango.svg", alt: "Mango" });
    expect((await axe(sticker.container)).violations).toEqual([]);
  });
});
