import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { IsometricCubes } from ".";
import { isometricCubesPresets } from "./presets";
import { cubesOf } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-28 IsometricCubes", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <IsometricCubes data-testid="box">
        <h2>Every crate, accounted for</h2>
      </IsometricCubes>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Every crate, accounted for" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<IsometricCubes data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<IsometricCubes data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("gives each moving row a size, or Safari leaves out the blocks on the far side", () => {
    show({});
    const rows = [...document.querySelectorAll("[data-x]")].map((cube) => cube.parentElement);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of new Set(rows)) expect(row).toHaveClass("size-px");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(isometricCubesPresets)).toEqual([
      "stepwell",
      "terracotta-yard",
      "paddy-terraces",
      "gopuram-stones",
    ]);
    expect(Object.values(isometricCubesPresets)[0]).toEqual({});
  });

  /** An 800 × 400 box on screen, with what its blocks were told to animate. */
  const show = (props: object) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    const moved: { x: number; y: number; delay: number; lift: number }[] = [];
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value(this: HTMLElement, frames: { transform: string }[], { delay }: { delay: number }) {
        const lift = Math.abs(
          Number.parseFloat(frames[1]?.transform.replace("translateY(", "") ?? "0"),
        );
        moved.push({ x: Number(this.dataset.x), y: Number(this.dataset.y), delay, lift });
      },
    });
    render(<IsometricCubes data-testid="box" {...props} />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    const send = (type: string, x: number, y: number) =>
      act(
        () =>
          void box.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true })),
      );
    return { box, moved, send, cubes: () => box.querySelectorAll<HTMLElement>("[data-x]") };
  };
  afterEach(() => Reflect.deleteProperty(HTMLElement.prototype, "animate"));

  it("fills the box with blocks, or flat tiles, never more than 450", () => {
    const { cubes } = show({ style: "tiles" });
    expect(cubes().length).toBeGreaterThan(100);
    expect(cubes()[0]?.className).toContain("bg-(--k-top)");
    for (const [width, height] of [
      [390, 700],
      [1440, 900],
      [3840, 2160],
    ] as const) {
      const { groups } = cubesOf({ size: 60, mix: 0, relief: 0.5, style: "blocks" }, width, height);
      const count = groups.reduce((sum, group) => sum + group.cubes.length, 0);
      expect(count).toBeGreaterThan(50);
      expect(count).toBeLessThanOrEqual(450);
    }
  });

  it("lifts the blocks near the pointer in a ripple with followPointer, the nearest first and highest", () => {
    const { moved, send, cubes } = show({ followPointer: true });
    send("pointermove", 400, 200);
    expect(moved.length).toBeGreaterThan(10);
    expect(moved.length).toBeLessThan(cubes().length);
    const order = [...moved].sort((a, b) => a.delay - b.delay);
    expect(order[0]?.lift).toBeGreaterThan(order.at(-1)?.lift ?? 0);
    // A hair's move doesn't start another.
    const count = moved.length;
    send("pointermove", 402, 200);
    expect(moved).toHaveLength(count);
  });

  it("starts the ripple where a finger taps", () => {
    const { moved, send } = show({ followPointer: true });
    send("pointerdown", 100, 100);
    expect(moved.length).toBeGreaterThan(5);
    expect(Math.max(...moved.map(({ x }) => x))).toBeLessThan(500);
  });

  it("ignores the pointer without followPointer, and with reduced motion", () => {
    const plain = show({});
    plain.send("pointermove", 400, 200);
    expect(plain.moved).toEqual([]);
    cleanup();
    systemReduces(true);
    const still = show({ followPointer: true });
    still.send("pointermove", 400, 200);
    still.send("pointerdown", 400, 200);
    expect(still.moved).toEqual([]);
    expect(still.cubes()[0]?.parentElement?.className).toContain("motion-reduce:animate-none");
  });
});
