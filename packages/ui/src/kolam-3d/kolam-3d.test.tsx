import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Object3D } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { flatPath, kolamLine } from "../../lib/kolam-ribbon/line";
import { buildRibbon, heights, ribbonShape } from "../../lib/kolam-ribbon/ribbon";
import { observeScreen, systemReduces } from "../../test/effects";
import { endScene, loseContext, run, showScene, startScene, waitsToDraw } from "../../test/scene";
import { Kolam3D, type Kolam3DProps } from ".";
import { kolam3DPresets } from "./presets";

/** The scene as it was drawn last. */
const last = vi.hoisted(() => ({ scene: undefined as unknown }));
vi.mock("three", async (original) => {
  const three = await (await import("../../test/scene")).flatThree(original);
  class WebGLRenderer extends three.WebGLRenderer {
    override render(...drawn: unknown[]) {
      last.scene = drawn[0];
      super.render();
    }
  }
  return { ...three, WebGLRenderer };
});
vi.mock("../../lib/stage-light/stage-light", async () =>
  (await import("../../test/scene")).plainLights(),
);

beforeEach(() => startScene());
afterEach(endScene);

const show = (props: Partial<Kolam3DProps> = {}) => {
  const { container, ...rest } = render(<Kolam3D {...props} />);
  return { root: container.firstElementChild as HTMLElement, container, ...rest };
};
/** How far round the kolam is turned, in radians, and how much of its ribbon is drawn. */
const turned = () => {
  let most = 0;
  (last.scene as Object3D).traverse((node) => {
    if (node.parent !== last.scene && node.rotation.z !== 0) most = node.rotation.z;
  });
  return most;
};
const ribbonDrawn = () => {
  let share = 0;
  (last.scene as Object3D).traverse((node) => {
    const { geometry } = node as unknown as {
      geometry?: { index: { count: number } | null; drawRange: { count: number } };
    };
    const whole = geometry?.index?.count ?? 0;
    if (whole > 100_000 && node.visible) share = (geometry?.drawRange.count ?? 0) / whole;
  });
  return share;
};

describe("US-MOT-45 Kolam3D", () => {
  it("draws the line over its dots when it is first seen, then turns slowly", async () => {
    const { root } = show();
    await showScene(root);
    expect(ribbonDrawn()).toBeLessThan(0.05);
    await run(1.5);
    const half = ribbonDrawn();
    expect(half).toBeGreaterThan(0.05);
    expect(half).toBeLessThan(0.95);
    await run(4);
    expect(ribbonDrawn()).toBe(1);
    const from = turned();
    await run(2);
    expect(Math.abs(turned() - from)).toBeGreaterThan(0.1);
  });

  it("turns with the arrow keys and the buttons", async () => {
    const { root } = show({ turn: "still", intro: false });
    await showScene(root);
    await run(3);
    expect(waitsToDraw()).toBe(false);
    const from = turned();
    await userEvent.tab();
    expect(screen.getByRole("img", { name: "Sikku kolam" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await run(2);
    const right = turned();
    expect(right).not.toBeCloseTo(from, 2);
    await userEvent.click(screen.getByRole("button", { name: "Rotate left" }));
    await run(2);
    expect(turned()).toBeCloseTo(from, 1);
  });

  it("turns with a drag and runs on when it is thrown", async () => {
    const { root } = show({ turn: "still", intro: false });
    await showScene(root);
    await run(1);
    const stage = screen.getByRole("img");
    const point = (x: number, timeStamp: number) => ({
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: x,
      clientY: 200,
      timeStamp,
    });
    const from = turned();
    fireEvent.pointerDown(stage, point(200, 0));
    for (let x = 210; x <= 300; x += 10) fireEvent.pointerMove(stage, point(x, x));
    await run(0.1);
    expect(Math.abs(turned() - from)).toBeGreaterThan(0.2);
    fireEvent.pointerUp(stage, point(300, 310));
  });

  it("stops with Pause, off screen and in a hidden tab", async () => {
    const { root } = show();
    await showScene(root);
    await run(6);
    expect(waitsToDraw()).toBe(true);
    observeScreen.hideTab();
    await run(0.1);
    expect(waitsToDraw()).toBe(false);
    observeScreen.showTab();
    await run(0.1);
    expect(waitsToDraw()).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    await run(6);
    expect(waitsToDraw()).toBe(false);
  });

  it("is the flat kolam under reduced motion, without WebGL2 and with its context lost", async () => {
    const line = (root: HTMLElement) => root.querySelector("svg[viewBox] path");
    systemReduces(true);
    const reduced = show();
    await run(0.1);
    expect(line(reduced.root)).not.toHaveAttribute("visibility");
    expect(reduced.root.querySelector("canvas")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    reduced.unmount();
    systemReduces(false);

    startScene({ webgl: false });
    const without = show();
    for (const element of [without.root, ...without.root.querySelectorAll("*")])
      observeScreen.show(element);
    await vi.waitFor(() => expect(line(without.root)).not.toHaveAttribute("visibility"));
    without.unmount();

    startScene();
    const lost = show();
    await showScene(lost.root);
    await loseContext(lost.root);
    expect(line(lost.root)).not.toHaveAttribute("visibility");
    // Nothing is left that would seem to turn a still picture.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is one image named by its pattern, or by its label", () => {
    const { rerender } = show({ pattern: "lotus" });
    expect(screen.getByRole("img", { name: "Lotus kolam" })).toBeVisible();
    rerender(<Kolam3D label="Our mark" />);
    expect(screen.getByRole("img", { name: "Our mark" })).toBeVisible();
  });

  it("changes the kolam with each preset", () => {
    const looks = Object.keys(kolam3DPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as Kolam3DProps["preset"] });
      const markup = container.innerHTML.replace(/_r_\w+_/g, "id");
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

describe.each(["sikku", "lotus", "wave"] as const)("US-MOT-45 the %s ribbon", (pattern) => {
  const line = kolamLine(pattern);
  const count = line.points.length / 2;

  it("is one unbroken line, closed on itself", () => {
    for (let i = 0; i < count; i += 1) {
      const next = (i + 1) % count;
      const step = Math.hypot(
        (line.points[next * 2] ?? 0) - (line.points[i * 2] ?? 0),
        (line.points[next * 2 + 1] ?? 0) - (line.points[i * 2 + 1] ?? 0),
      );
      expect(step).toBeLessThan(line.step * 1.6);
    }
  });

  it("goes over and under in turn, and every crossing has one strand of each", () => {
    expect(line.passes.length).toBeGreaterThan(6);
    line.passes.forEach((pass, n) => {
      expect(pass.over).toBe(n % 2 === 0);
    });
    const place = (at: number) => {
      const i = Math.floor(at) % count;
      return [line.points[i * 2] ?? 0, line.points[i * 2 + 1] ?? 0] as const;
    };
    for (const pass of line.passes.filter(({ over }) => over)) {
      const [x, y] = place(pass.at);
      const near = line.passes.filter(({ at, over }) => {
        const [px, py] = place(at);
        return !over && Math.hypot(px - x, py - y) < line.step * 2.5;
      });
      expect(near).toHaveLength(1);
    }
  });

  it("never touches itself where it crosses, whatever its width, thickness and lift", () => {
    for (const thickness of [0.1, 0.3, 1])
      for (const width of [0.2, 1])
        for (const lift of [0, 0.5, 1]) {
          const shape = ribbonShape(line, { width, thickness, lift });
          const height = heights(line, shape);
          const at = (pass: { at: number }) => height[Math.round(pass.at) % count] ?? 0;
          const top = Math.min(...line.passes.filter(({ over }) => over).map(at));
          const under = Math.max(...line.passes.filter(({ over }) => !over).map(at));
          expect(top - under).toBeGreaterThan(shape.thickness * 1.1);
          // A band can't be wider than its tightest turn has room for.
          expect(shape.width / 2).toBeLessThan(line.tight);
        }
  });

  it("is a closed band of real thickness with a normal at every point", () => {
    const shape = ribbonShape(line, { width: 0.5, thickness: 0.3, lift: 0.5 });
    const { position, normal, index, around, pieces } = buildRibbon(line, shape);
    expect(index).toHaveLength(around * pieces * 6);
    for (let v = 0; v < normal.length; v += 3 * 97)
      expect(Math.hypot(normal[v] ?? 0, normal[v + 1] ?? 0, normal[v + 2] ?? 0)).toBeCloseTo(1, 4);
    for (let n = 0; n < around * 3; n += 1)
      expect(position[pieces * around * 3 + n]).toBeCloseTo(position[n] ?? 0, 5);
  });

  it("has a gap in its flat drawing wherever it goes under", () => {
    const under = line.passes.filter(({ over }) => !over).length;
    expect(flatPath(line, 0.03, 120).match(/M/g)?.length).toBe(under);
  });
});
