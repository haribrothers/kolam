import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { kolamPatterns } from "../../system/kolam";
import { weave } from "../../system/path-weave";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextAlongPath } from ".";
import { type TextAlongPathProps, textAlongPathLines } from "./styles";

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
    const line = () => item().querySelector("[data-line]")?.getAttribute("d");
    expect(line()).toBe(kolamPatterns.sikku.line);
    const start = offset();
    wait(2000);
    expect(offset()).toBe(start);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<TextAlongPath text="One line" path="wave" data-testid="item" />);
    expect(line()).toBe(textAlongPathLines.wave);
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
    open({ text: "a".repeat(800) });
    expect(runs()[0]?.textContent).toMatch(/^a+…$/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("longer than its path"));
    expect(item().querySelector(".sr-only")).toHaveTextContent("a".repeat(800));
  });

  describe("where the path crosses itself", () => {
    /** A flat figure of eight, 100 wide, that crosses once in its middle. */
    const eight = {
      getTotalLength: () => 100,
      getPointAtLength: (at: number) => {
        const turn = (at / 100) * 2 * Math.PI + 0.3;
        return { x: 50 * Math.sin(turn), y: 25 * Math.sin(turn * 2) };
      },
    };
    const woven = (way = eight) =>
      weave(way, { scale: 4, corner: [-60, -35], size: 12, band: 18, gap: 2 });
    const ends = (path: string) => {
      const points = path.match(/-?[\d.]+/g)?.map(Number) ?? [];
      return [points.slice(0, 2), points.slice(-2)] as [number[], number[]];
    };

    it("passes one strand over the other, far enough to cover the whole of it", () => {
      const { overs } = woven();
      expect(overs).toHaveLength(1);
      const [from, to] = ends(overs[0]?.cut ?? "");
      const middle = [240, 140];
      for (const end of [from, to])
        expect(Math.hypot((end[0] ?? 0) - 240, (end[1] ?? 0) - 140)).toBeGreaterThan(20);
      // It goes through the crossing: its two ends lie on either side of it.
      expect(((from[0] ?? 0) - (middle[0] ?? 0)) * ((to[0] ?? 0) - (middle[0] ?? 0))).toBeLessThan(
        0,
      );
    });

    it("leaves a path that never crosses as it is", () => {
      const ring = {
        getTotalLength: () => 100,
        getPointAtLength: (at: number) => ({
          x: 50 * Math.cos((at / 100) * 2 * Math.PI),
          y: 50 * Math.sin((at / 100) * 2 * Math.PI),
        }),
      };
      expect(woven(ring).overs).toEqual([]);
    });

    it("cuts the strand below away there, and draws the one on top with its band", () => {
      Object.assign(SVGElement.prototype, eight, {
        getBBox: () => ({ x: -50, y: -25, width: 100, height: 50 }),
      });
      open({ band: true, loop: true });
      const [under] = item().querySelectorAll("mask");
      const below = item().querySelector("[data-band]")?.parentElement;
      expect(below).toHaveAttribute("mask", `url(#${under?.id})`);
      expect(item().querySelectorAll("[data-over]")).toHaveLength(1);
      const on = item().querySelector("[data-over] textPath");
      expect(on).toHaveTextContent("One line");
      const start = on?.getAttribute("startOffset");
      wait(1000);
      expect(on?.getAttribute("startOffset")).not.toBe(start);
    });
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
