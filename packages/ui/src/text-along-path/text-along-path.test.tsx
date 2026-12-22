import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { kolamPatterns } from "../../system/kolam";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextAlongPath } from ".";
import type { TextAlongPathProps } from "./styles";

/** jsdom measures no paths: a round one 100 units long, and letters 2 units wide. */
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);
  Object.assign(SVGElement.prototype, {
    getTotalLength: () => 100,
    getBBox: () => ({ x: 0, y: 0, width: 32, height: 32 }),
    getPointAtLength: (at: number) => ({
      x: 16 + 16 * Math.cos((at / 100) * 2 * Math.PI),
      y: 16 + 16 * Math.sin((at / 100) * 2 * Math.PI),
    }),
    getComputedTextLength(this: SVGElement) {
      return (this.textContent ?? "").length * 2;
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  observeScreen.reset();
});

const item = () => screen.getByTestId("item");
const runs = () => [...item().querySelectorAll("textPath")];
const offset = () => Number(runs()[0]?.getAttribute("startOffset"));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const open = (props: Partial<TextAlongPathProps> = {}) => {
  const view = render(<TextAlongPath text="One line" data-testid="item" {...props} />);
  act(() => observeScreen.show(item()));
  return view;
};

describe("US-MOT-25 TextAlongPath", () => {
  it("sits still on the sikku path, and takes the others or a path of your own", () => {
    const { rerender } = open();
    const line = () => item().querySelector("path")?.getAttribute("d");
    expect(line()).toBe(kolamPatterns.sikku.line);
    const start = offset();
    wait(2000);
    expect(offset()).toBe(start);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<TextAlongPath text="One line" path="wave" data-testid="item" />);
    expect(line()).toBe(kolamPatterns.wave.line);
    rerender(<TextAlongPath text="One line" path="M0 0H100" data-testid="item" />);
    expect(line()).toBe("M0 0H100");
  });

  it("moves along the path with loop, faster or slower by speed", () => {
    const far = (speed: "slow" | "normal" | "fast") => {
      const { unmount } = open({ loop: true, speed });
      const start = offset();
      wait(2000);
      const moved = offset() - start;
      unmount();
      return moved;
    };
    const [slow, normal, fast] = [far("slow"), far("normal"), far("fast")];
    expect(slow).toBeGreaterThan(0);
    expect(normal).toBeGreaterThan(slow);
    expect(fast).toBeGreaterThan(normal);
  });

  it("shows a pause button whenever it loops", () => {
    open({ loop: true });
    wait(1000);
    fireEvent.click(screen.getByRole("button", { name: /^Pause/ }));
    wait(5000);
    const rest = offset();
    wait(1000);
    expect(offset()).toBe(rest);
  });

  it("draws a band behind the text, wider than its letters, in bandColor", () => {
    const { rerender } = open({ band: true });
    const band = () => item().querySelector("[data-band]");
    expect(band()).toHaveAttribute("stroke", "var(--accent-subtle)");
    const size = Number.parseFloat(runs()[0]?.closest("text")?.style.fontSize ?? "");
    expect(Number(band()?.getAttribute("stroke-width"))).toBeGreaterThan(size * 1.2);
    rerender(<TextAlongPath text="One line" band bandColor="chart-3" data-testid="item" />);
    expect(band()?.getAttribute("stroke")).toContain("--chart-3");
  });

  it("moves along from the keyboard when it can be dragged", () => {
    open({ loop: true, draggable: true });
    const track = screen.getByRole("slider", { name: "Position along the path" });
    wait(3000);
    const step = (key: string) => {
      const start = Number(track.getAttribute("aria-valuenow"));
      fireEvent.keyDown(track, { key });
      wait(300);
      return Number(track.getAttribute("aria-valuenow")) - start;
    };
    expect(step("ArrowRight")).toBeGreaterThan(0);
    expect(step("ArrowLeft")).toBeLessThanOrEqual(0);
  });

  it("cuts text longer than its path with an ellipsis and warns in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    open({ text: "a".repeat(80) });
    expect(runs()[0]?.textContent).toMatch(/^a+…$/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("longer than its path"));
    expect(item().querySelector(".sr-only")).toHaveTextContent("a".repeat(80));
  });

  it("is read once as plain text", async () => {
    const { container } = open({ loop: true, repeat: true });
    vi.useRealTimers();
    expect(runs().length).toBeGreaterThan(1);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(item().querySelector(".sr-only")).toHaveTextContent("One line");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("rests on its path under reduced motion", () => {
    systemReduces(true);
    const { unmount } = open({ loop: true });
    const start = offset();
    wait(2000);
    expect(offset()).toBe(start);
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <TextAlongPath text="One line" loop data-testid="item" />
      </MotionConfig>,
    );
    expect(item()).toHaveAttribute("data-still");
  });
});
