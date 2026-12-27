import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { RingCarousel, type RingCarouselProps } from ".";
import { ringCarouselPresets } from "./presets";

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

const items = ["Hills", "Tram", "Fern", "Shore", "Pool", "Cliffs", "Cabin", "Room"].map((alt) => ({
  src: `/${alt}.webp`,
  alt,
}));
const show = (props: Partial<RingCarouselProps> = {}) =>
  render(<RingCarousel items={items} label="Walks" intro="none" {...props} />);
const ring = () => screen.getByRole("region", { name: "Walks" });
const stage = () => screen.getByRole("group", { name: "Cards" });
const cards = () => [...ring().querySelectorAll<HTMLElement>("[aria-roledescription=card]")];
const front = () => ring().querySelector("[data-front]")?.getAttribute("aria-label");

describe("US-MOT-33 RingCarousel", () => {
  it("stands the cards on a drum tilted 6°, the front one facing and the others turned and faded", () => {
    show();
    const [first, second] = cards();
    expect((stage().firstElementChild as HTMLElement).style.transform).toContain("rotateX(-6deg)");
    expect(first?.style.transform).toContain("rotateY(0");
    expect(second?.style.transform).toContain("rotateY(45");
    expect(Number(first?.style.getPropertyValue("--ring-fade"))).toBe(0);
    expect(Number(second?.style.getPropertyValue("--ring-fade"))).toBeGreaterThan(0);
  });

  it.each(["garland", "wheel", "courtyard"] as const)("takes the shape %s", (shape) => {
    show({ shape });
    expect(ring()).toHaveAttribute("data-shape", shape);
    const turned = { garland: "translate3d", wheel: "rotateX(-45", courtyard: "rotateY(-45" };
    expect(cards()[1]?.style.transform).toContain(turned[shape]);
  });

  it("names each card by its place, in the order of the list", () => {
    show();
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual(
      items.map((_, at) => `${at + 1} of 8`),
    );
  });

  it("turns with Previous and Next, the arrow keys, Home and End, and announces the card", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    show({ onChange });
    await user.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("2 of 8");
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByText("2 of 8: Tram")).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    expect(front()).toBe("8 of 8");
    act(() => stage().focus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(front()).toBe("2 of 8");
    await user.keyboard("{ArrowLeft}");
    expect(front()).toBe("1 of 8");
    await user.keyboard("{End}");
    expect(front()).toBe("8 of 8");
    await user.keyboard("{Home}");
    expect(front()).toBe("1 of 8");
  });

  it("turns the other way in right-to-left text", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <RingCarousel items={items} label="Walks" intro="none" />
      </div>,
    );
    act(() => stage().focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(front()).toBe("2 of 8");
    // The card after the front one now stands on the left.
    expect(cards()[2]?.style.transform).toContain("rotateY(-45deg)");
  });

  it("brings a side card to the front when it is clicked, unless that is off", () => {
    const { unmount } = show();
    fireEvent.click(cards()[2] as HTMLElement);
    expect(front()).toBe("3 of 8");
    unmount();
    show({ focusOnClick: false });
    fireEvent.click(cards()[2] as HTMLElement);
    expect(front()).toBe("1 of 8");
  });

  it("lands on a card after a drag, and leaves a finger that moves up to the page", () => {
    show();
    const drag = (dx: number, dy: number) => {
      const at = (x: number, y: number) => ({
        pointerId: 1,
        pointerType: "touch",
        clientX: 300 + x,
        clientY: 200 + y,
      });
      fireEvent.pointerDown(stage(), at(0, 0));
      fireEvent.pointerMove(stage(), at(dx * 0.1, dy * 0.1));
      fireEvent.pointerMove(stage(), at(dx, dy));
      fireEvent.pointerUp(stage(), at(dx, dy));
    };
    drag(20, 260);
    expect(front()).toBe("1 of 8");
    expect(stage().className).toContain("touch-pan-y");
    drag(-250, 10);
    expect(front()).not.toBe("1 of 8");
    expect(ring().querySelector("[aria-live]")?.textContent).toMatch(/^\d of 8: \w+$/);
  });

  it("steps by itself, waits under the pointer and with focus, and stops with Pause", () => {
    vi.useFakeTimers();
    show({ autoplay: "step", interval: 3 });
    act(() => observeScreen.show(ring()));
    expect(ring()).toHaveAttribute("data-playing");
    act(() => vi.advanceTimersByTime(4500));
    expect(front()).toBe("2 of 8");
    fireEvent.pointerEnter(stage(), { pointerType: "mouse" });
    expect(ring()).not.toHaveAttribute("data-playing");
    act(() => vi.advanceTimersByTime(9000));
    expect(front()).toBe("2 of 8");
    fireEvent.pointerLeave(stage());
    expect(ring()).toHaveAttribute("data-playing");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(ring()).not.toHaveAttribute("data-playing");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(ring()).toHaveAttribute("data-playing");
  });

  it("stands still off screen and in a hidden tab", () => {
    show();
    expect(ring()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.show(ring()));
    expect(ring()).toHaveAttribute("data-playing");
    act(() => observeScreen.hideTab());
    expect(ring()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.showTab());
    act(() => observeScreen.hide(ring()));
    expect(ring()).not.toHaveAttribute("data-playing");
  });

  it("lies in a flat row under reduced motion, with no autoplay", async () => {
    systemReduces(true);
    show();
    expect(ring()).toHaveAttribute("data-still");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    for (const card of cards()) expect(card.style.transform).toMatch(/^translateX\([^)]+\)$/);
    await userEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(cards()[1]?.style.transform).toBe("translateX(0px)");
  });

  it("changes shape, movement and look with each preset", () => {
    const looks = Object.keys(ringCarouselPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as RingCarouselProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
