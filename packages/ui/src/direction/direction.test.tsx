import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Slider } from "../slider";
import { Direction, implementations } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.getAnimations ??= () => [];
});
// jsdom has no layout; slider thumbs stay hidden until they can measure the track.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 200,
    bottom: 20,
    width: 200,
    height: 20,
    toJSON: () => ({}),
  });
});
afterEach(() => vi.restoreAllMocks());

describe.each(eachPrimitive(implementations))("US-CMP-30 Direction (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("sets dir on a wrapper that adds no box of its own", () => {
    const { container } = renderIn(
      <Direction dir="rtl">
        <p>مرحبا</p>
      </Direction>,
    );
    const wrapper = container.querySelector("[data-slot=direction]");
    expect(wrapper).toHaveAttribute("dir", "rtl");
    expect(wrapper?.className).toBe("contents");
    expect(screen.getByText("مرحبا").parentElement).toBe(wrapper);
  });

  it("keeps the caller's classes in place of the boxless default", () => {
    const { container } = renderIn(
      <Direction dir="ltr" className="flex gap-2">
        <p>Hello</p>
      </Direction>,
    );
    expect(container.querySelector("[data-slot=direction]")?.className).toBe("flex gap-2");
  });

  for (const [dir, increase] of [
    ["ltr", "{ArrowRight}"],
    ["rtl", "{ArrowLeft}"],
  ] as const) {
    it(`makes slider arrows follow the reading direction (${dir})`, async () => {
      const user = userEvent.setup();
      renderIn(
        <Direction dir={dir}>
          <Slider aria-label="Volume" defaultValue={[40]} />
        </Direction>,
      );
      await act(async () => {});
      const thumb = screen.getByRole("slider", { name: "Volume" });
      thumb.focus();
      await user.keyboard(increase);
      expect(thumb).toHaveAttribute("aria-valuenow", "41");
    });
  }

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <Direction dir="rtl">
        <p lang="ar">آشا كومار · مالكة</p>
      </Direction>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
