import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { endScene, loseContext, run, showScene, startScene, waitsToDraw } from "../../test/scene";
import { BadgeSwing, type BadgeSwingProps } from ".";
import { mostLight, placeBadge } from "./badge-swing-place.engine";
import { createStrap, type StrapSettings } from "./badge-swing-strap.engine";
import { badgeSwingPresets } from "./presets";

vi.mock("three", async (original) => (await import("../../test/scene")).flatThree(original));
vi.mock("../../lib/stage-light/stage-light", async () =>
  (await import("../../test/scene")).plainLights(),
);

beforeEach(() => startScene());
afterEach(endScene);

const show = (props: Partial<BadgeSwingProps> = {}) => {
  const { container, ...rest } = render(
    <BadgeSwing name="Anjali Rao" role="Design engineer" event="Pulli Conf 2027" {...props} />,
  );
  return { root: container.firstElementChild as HTMLElement, container, ...rest };
};
const badge = () => screen.getByRole("group", { name: "Event badge" });
/** Where the badge's middle is, in px from the stage's, from the matrix that moves it. */
const at = () => {
  const [x, y] = (/matrix3d\((.+)\)/.exec(badge().style.transform)?.[1] ?? "")
    .split(",")
    .slice(12)
    .map(Number);
  return { x: x ?? Number.NaN, y: y ?? Number.NaN };
};

describe("US-MOT-45 BadgeSwing", () => {
  it("drops in from above on its strap, swings and settles", async () => {
    const { root } = show({ breeze: 0 });
    await showScene(root);
    const began = at().y;
    const ways: number[] = [];
    for (let step = 0; step < 40; step += 1) {
      await run(0.1);
      ways.push(at().x);
    }
    expect(at().y).toBeGreaterThan(began + 100);
    expect(Math.min(...ways)).toBeLessThan(-3);
    expect(Math.max(...ways)).toBeGreaterThan(3);
    await run(12);
    expect(Math.abs(at().x)).toBeLessThan(1);
    expect(waitsToDraw()).toBe(false);
  });

  it("is pulled by a drag, and swings back when it is let go", async () => {
    const { root } = show({ breeze: 0 });
    await showScene(root);
    await run(12);
    const point = (x: number, y: number) => ({
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: x,
      clientY: y,
    });
    fireEvent.pointerDown(badge(), point(300, 260));
    fireEvent.pointerMove(badge(), point(330, 262));
    fireEvent.pointerMove(badge(), point(420, 270));
    await run(1);
    expect(at().x).toBeGreaterThan(50);
    fireEvent.pointerUp(badge(), point(420, 270));
    let least = 0;
    for (let step = 0; step < 20; step += 1) {
      await run(0.1);
      least = Math.min(least, at().x);
    }
    expect(least).toBeLessThan(-10);
    // A drag isn't a click, so it still shows its front.
    expect(screen.getByText("Design engineer")).toBeVisible();
    expect(root).not.toHaveAttribute("data-turned");
  });

  it("leaves a finger that goes up or down to scroll the page", async () => {
    const { root } = show({ breeze: 0 });
    await showScene(root);
    await run(12);
    const touch = (y: number) => ({
      pointerId: 1,
      pointerType: "touch",
      button: 0,
      clientX: 300,
      clientY: y,
    });
    fireEvent.pointerDown(badge(), touch(260));
    fireEvent.pointerMove(badge(), touch(300));
    fireEvent.pointerMove(badge(), touch(380));
    await run(0.5);
    expect(waitsToDraw()).toBe(false);
  });

  it("is nudged by the arrow keys and swung by Enter while it has focus", async () => {
    const { root } = show({ breeze: 0 });
    await showScene(root);
    await run(12);
    await userEvent.tab();
    expect(badge()).toHaveFocus();
    expect(badge()).toHaveAccessibleDescription(
      "Push it with the arrow keys, or press Enter for a swing.",
    );
    await userEvent.keyboard("{ArrowRight}");
    await run(0.2);
    const nudged = at().x;
    expect(nudged).toBeGreaterThan(4);
    await run(12);
    await userEvent.keyboard("{Enter}");
    await run(0.2);
    expect(Math.abs(at().x)).toBeGreaterThan(nudged * 1.5);
  });

  it("turns over with a click or the button, and only the side in view is read", async () => {
    const { root } = show();
    await showScene(root);
    await run(3);
    expect(screen.getByText("Design engineer").closest("[inert]")).toBeNull();
    fireEvent.pointerDown(badge(), { pointerId: 1, button: 0, clientX: 300, clientY: 260 });
    fireEvent.pointerUp(badge(), { pointerId: 1, clientX: 300, clientY: 260 });
    await run(0.5);
    expect(root).toHaveAttribute("data-turned");
    expect(screen.getByText("Design engineer").closest("[inert]")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Turn over" }));
    await run(0.5);
    expect(root).not.toHaveAttribute("data-turned");
  });

  it("holds its words once each for a screen reader, whatever is woven into the strap", () => {
    show({ strapText: "PULLI CONF" });
    const read = [...badge().querySelectorAll("p")].filter((p) => !p.closest("[aria-hidden]"));
    expect(read.map((p) => p.textContent)).toEqual([
      "Pulli Conf 2027",
      "Anjali Rao",
      "Design engineer",
    ]);
  });

  it.each([
    ["reduced motion", () => systemReduces(true)],
    ["no WebGL2", () => startScene({ webgl: false })],
  ])("hangs still with %s, and still turns over", async (_name, without) => {
    without();
    const { root } = show();
    await run(0.1);
    for (const element of [root, ...root.querySelectorAll("*")]) observeScreen.show(element);
    await vi.waitFor(() => expect(badge()).toBeVisible());
    expect(root).toHaveAttribute("data-still");
    expect(badge().style.transform).toBe("");
    expect(waitsToDraw()).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Turn over" }));
    expect(root).toHaveAttribute("data-turned");
  });

  it("hangs still when the drawing context is lost", async () => {
    const { root } = show();
    await showScene(root);
    await run(1);
    await loseContext(root);
    expect(root).toHaveAttribute("data-still");
    expect(badge().style.transform).toBe("");
  });

  it("draws nothing off screen or in a hidden tab, and stops the breeze with Pause", async () => {
    const { root } = show();
    await showScene(root);
    expect(waitsToDraw()).toBe(true);
    observeScreen.hideTab();
    await run(0.1);
    expect(waitsToDraw()).toBe(false);
    observeScreen.showTab();
    await run(0.1);
    expect(waitsToDraw()).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    await run(15);
    expect(waitsToDraw()).toBe(false);
    expect(screen.getByRole("button", { name: "Play" })).toBeVisible();
  });

  it("keeps its words at 4.5:1 with the most light a finish may lay over them", () => {
    // The kit's own surface and text, light and dark. The light is added to both.
    const luminance = (grey: number) =>
      grey <= 0.04045 ? grey / 12.92 : ((grey + 0.055) / 1.055) ** 2.4;
    const contrast = (a: number, b: number) => {
      const [dim, bright] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
      return (bright + 0.05) / (dim + 0.05);
    };
    // Up to a half of the light is taken away where the badge is turned from it.
    for (const [text, surface] of [
      [0.09, 1],
      [0.98, 0.1],
    ] as const)
      for (const kept of [1, 0.9, 0.8])
        for (let light = 0; light <= mostLight; light += 0.02)
          expect(
            contrast(Math.min(1, text * kept + light), Math.min(1, surface * kept + light)),
          ).toBeGreaterThan(4.5);
  });

  it("fits the stage at any size and strap length", () => {
    for (const orientation of ["portrait", "landscape"] as const)
      for (const size of [0.3, 0.65, 0.9])
        for (const strapLength of [0, 0.45, 1]) {
          const { strap, clip, height } = placeBadge({ size, strapLength, orientation });
          expect(strap + clip + height).toBeLessThanOrEqual(0.951);
          expect(strap).toBeGreaterThan(0.02);
        }
  });

  it("changes the badge with each preset", () => {
    const looks = Object.keys(badgeSwingPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as BadgeSwingProps["preset"] });
      const markup = container.innerHTML.replace(/_r_\w+_/g, "id");
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container, root } = show();
    expect((await axe(container)).violations).toEqual([]);
    await showScene(root);
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-MOT-45 the badge's strap", () => {
  const settings: StrapSettings = {
    length: 0.5,
    hang: 0.4,
    gravity: 1,
    damping: 0.4,
    stretch: 0.4,
    breeze: 0,
  };
  const strapWith = (changed: Partial<StrapSettings> = {}) =>
    createStrap(() => ({ ...settings, ...changed }));
  const go = (strap: ReturnType<typeof strapWith>, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) strap.step(1 / 60);
  };
  /** How long it takes to come to rest, in seconds. */
  const settles = (strap: ReturnType<typeof strapWith>) => {
    let t = 0;
    while (strap.step(1 / 60) && t < 90) t += 1 / 60;
    return t;
  };

  it("bends like cloth: its middle trails the badge as it swings", () => {
    const strap = strapWith();
    strap.push(1.6);
    let bend = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      strap.step(1 / 60);
      const middle = strap.points[6 * 3] ?? 0;
      bend = Math.max(bend, Math.abs(middle - (strap.points[12 * 3] ?? 0) / 2));
    }
    expect(bend).toBeGreaterThan(0.004);
  });

  it("gives when it is pulled, further with more stretch, and springs back", () => {
    const pulled = (stretch: number) => {
      const strap = strapWith({ stretch });
      strap.hold({ x: 0, y: -1.3, z: 0 });
      go(strap, 1.5);
      const { y } = strap.badge;
      strap.hold(undefined);
      go(strap, 12);
      expect(strap.badge.y).toBeCloseTo(-0.9, 1);
      return -y - 0.9;
    };
    const [stiff, soft] = [pulled(0), pulled(1)];
    expect(stiff).toBeGreaterThan(0);
    expect(soft).toBeGreaterThan(stiff + 0.03);
  });

  it("twists with the badge as it turns over, and faces the other way", () => {
    const strap = strapWith();
    strap.flip();
    let twist = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      strap.step(1 / 60);
      twist = Math.max(twist, Math.abs(strap.twist));
    }
    expect(twist).toBeGreaterThan(0.3);
    go(strap, 6);
    expect(strap.turn).toBeCloseTo(Math.PI, 1);
  });

  it("settles sooner with more damping and never with a breeze", () => {
    const thrown = (changed: Partial<StrapSettings>) => {
      const strap = strapWith(changed);
      strap.push(1.5);
      return settles(strap);
    };
    expect(thrown({ damping: 1 })).toBeLessThan(thrown({ damping: 0.4 }));
    expect(thrown({ damping: 0.4 })).toBeLessThan(15);
    expect(thrown({ breeze: 0.3 })).toBeGreaterThan(89);
  });

  it("stays on the stage however hard it is thrown", () => {
    const strap = strapWith();
    strap.hold({ x: 0.3, y: -1.2, z: 0 });
    go(strap, 0.5);
    strap.hold({ x: 0, y: 3, z: 0 });
    go(strap, 0.1);
    strap.hold(undefined);
    let high = -9;
    for (let t = 0; t < 3; t += 1 / 60) {
      strap.step(1 / 60);
      high = Math.max(high, strap.badge.y);
      expect(Number.isFinite(strap.badge.x)).toBe(true);
    }
    // 0 is where the strap is fixed, a quarter of a stage above what shows.
    expect(high).toBeLessThan(-0.1);
  });
});
