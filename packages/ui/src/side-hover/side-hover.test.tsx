import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { SideHover, type SideHoverProps } from ".";

const animate = vi.fn((..._args: unknown[]) => ({ cancel() {} }) as unknown as Animation);
afterEach(() => {
  observeScreen.reset();
  animate.mockClear();
  Reflect.deleteProperty(Element.prototype, "animate");
});

const show = (props: Partial<SideHoverProps> = {}) => {
  Element.prototype.animate = animate as never;
  return render(
    <SideHover content={<a href="#house">House on Lake Road</a>} {...props}>
      <img src="/room.webp" alt="A room" />
    </SideHover>,
  );
};
const root = () => document.querySelector("[data-card=side-hover]") as HTMLElement;
const caption = () => document.querySelector("[data-slot=side-hover-caption]") as HTMLElement;
function enter(x: number, y: number) {
  const box = { left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200 } as DOMRect;
  (root().firstElementChild as HTMLElement).getBoundingClientRect = () => box;
  fireEvent.pointerEnter(root(), { clientX: x, clientY: y, pointerType: "mouse" });
}
/** Where the caption set off from. */
const cameFrom = () =>
  animate.mock.calls
    .map(([steps]) => String((steps as Keyframe[])[0]?.transform))
    .find((from) => from.includes("%"));

describe("US-MOT-31 SideHover", () => {
  it.each([
    ["left", 2, 100, "translate(calc(-100% + -6rem), calc(0% + 0rem))"],
    ["right", 198, 100, "translate(calc(100% + 6rem), calc(0% + 0rem))"],
    ["top", 100, 2, "translate(calc(0% + 0rem), calc(-100% + -6rem))"],
    ["bottom", 100, 198, "translate(calc(0% + 0rem), calc(100% + 6rem))"],
  ])("slides the caption in from the %s when the pointer enters there", (_side, x, y, from) => {
    show();
    enter(x, y);
    expect(caption()).toHaveAttribute("data-shown");
    expect(cameFrom()).toBe(from);
  });

  it("fades the caption in on focus", async () => {
    show();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "House on Lake Road" })).toHaveFocus();
    expect(caption()).toHaveAttribute("data-shown");
    expect(animate).not.toHaveBeenCalled();
  });

  it('only fades with caption="fade"', () => {
    show({ caption: "fade" });
    enter(2, 100);
    expect(caption()).toHaveAttribute("data-shown");
    expect(animate).not.toHaveBeenCalled();
  });

  it("shows the caption at once under reduced motion", () => {
    systemReduces(true);
    show();
    enter(2, 100);
    expect(caption()).toHaveAttribute("data-shown");
    expect(animate).not.toHaveBeenCalled();
    expect(root()).toHaveAttribute("data-still");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
