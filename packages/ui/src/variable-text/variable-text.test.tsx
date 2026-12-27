import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { VariableText } from ".";
import type { VariableTextProps } from "./styles";

/** jsdom has no layout: letters 20 px wide, side by side, in a font with both axes. */
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const letter = this.closest("[data-letter]");
    if (letter) {
      const all = [...document.querySelectorAll("[data-letter]")];
      return new DOMRect(all.indexOf(letter) * 20, 0, 20, 40);
    }
    const axes = (this as HTMLElement).style.fontVariationSettings ?? "";
    const [weight = 400, width = 100] = [/"wght" (\d+)/, /"wdth" (\d+)/].map((axis) =>
      Number(axis.exec(axes)?.[1] ?? (axis.source.includes("wght") ? 400 : 100)),
    );
    if (axes && variable) return new DOMRect(0, 0, 10 + weight / 50 + width / 20, 40);
    return new DOMRect(0, 0, 200, 40);
  });
});
afterEach(() => {
  variable = true;
  vi.useRealTimers();
  vi.restoreAllMocks();
  observeScreen.reset();
});

let variable = true;
const text = () => screen.getByTestId("text");
const settle = () => act(() => vi.advanceTimersByTime(2000));
const weights = () =>
  [...text().querySelectorAll<HTMLElement>("[data-glyph]")].map((glyph) =>
    Number(/"wght" (\d+)/.exec(glyph.style.fontVariationSettings)?.[1] ?? 400),
  );
const pointer = (type: string, x: number, on: Element | Window = window) =>
  fireEvent(on, new MouseEvent(type, { bubbles: true, clientX: x, clientY: 20 }));
const open = (props: Partial<VariableTextProps> = {}) => {
  const view = render(
    <VariableText data-testid="text" {...props}>
      Landing
    </VariableText>,
  );
  act(() => observeScreen.show(text()));
  return view;
};

describe("US-MOT-50 VariableText", () => {
  it("makes the letters near the pointer heavier, the nearest most, and lets them settle", () => {
    open({ radius: 60 });
    settle();
    expect(weights()).toEqual(Array(7).fill(400));
    pointer("pointermove", 10);
    settle();
    const near = weights();
    expect(near[0]).toBe(900);
    expect(near[1]).toBeLessThan(900);
    expect(near[1]).toBeGreaterThan(near[2] ?? 0);
    expect(near[6]).toBe(400);
    fireEvent.pointerLeave(document.documentElement);
    settle();
    expect(weights()).toEqual(Array(7).fill(400));
  });

  it("swells only while pressed with mode=pressure", () => {
    open({ mode: "pressure" });
    pointer("pointermove", 10);
    settle();
    expect(weights()[0]).toBe(400);
    pointer("pointerdown", 10, text());
    settle();
    expect(weights()[0]).toBe(900);
    pointer("pointerup", 10);
    settle();
    expect(weights()[0]).toBe(400);
  });

  it("follows the scroll instead of the pointer with follow=scroll", () => {
    open({ follow: "scroll" });
    settle();
    expect(Math.max(...weights())).toBeGreaterThan(400);
    const before = weights();
    pointer("pointermove", 10);
    settle();
    expect(weights()).toEqual(before);
  });

  it("keeps a font without axes at its weight and warns in development", () => {
    variable = false;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    open();
    pointer("pointermove", 10);
    settle();
    expect(weights()).toEqual(Array(7).fill(400));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no weight or width axis"));
  });

  it("is read once as plain text", async () => {
    vi.useRealTimers();
    const { container } = render(<VariableText as="h2">Soft landing</VariableText>);
    expect(screen.getByRole("heading", { name: "Soft landing" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("keeps its resting weight under reduced motion", () => {
    systemReduces(true);
    const { unmount } = open();
    pointer("pointermove", 10);
    settle();
    expect(weights()).toEqual(Array(7).fill(400));
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <VariableText data-testid="text">Landing</VariableText>
      </MotionConfig>,
    );
    act(() => observeScreen.show(text()));
    pointer("pointermove", 10);
    settle();
    expect(weights()).toEqual(Array(7).fill(400));
  });
});
