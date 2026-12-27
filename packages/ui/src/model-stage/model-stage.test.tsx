import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Stage } from "../../lib/scene-3d/stage";
import { observeScreen, systemReduces } from "../../test/effects";
import { endScene, loseContext, run, showScene, startScene, waitsToDraw } from "../../test/scene";
import { ModelStage, type ModelStageProps } from ".";
import type { ModelSettings, ModelShared } from "./model-stage.engine";
import { modelStagePresets } from "./presets";

vi.mock("three", async (original) => (await import("../../test/scene")).flatThree(original));

/** What the component tells its scene, and a scene that only turns: the model needs a real card. */
const told = vi.hoisted(() => ({
  settings: undefined as unknown,
  shared: undefined as unknown,
  waits: undefined as Promise<void> | undefined,
  opened: [] as string[],
}));
vi.mock("./model-stage.engine", () => ({
  createModel: async ({ shared }: Stage<ModelShared>, first: ModelSettings) => {
    told.opened.push(first.src);
    told.shared = shared;
    await told.waits;
    return {
      update(settings: ModelSettings) {
        told.settings = settings;
      },
      frame: (seconds: number) => shared.turn.move(seconds, 0),
    };
  },
}));
const settings = () => told.settings as ModelSettings;
const shared = () => told.shared as ModelShared;

beforeEach(() => {
  startScene();
  told.waits = undefined;
  told.opened.length = 0;
});
afterEach(endScene);

const show = (props: Partial<ModelStageProps> = {}) => {
  const { container, ...rest } = render(
    <ModelStage src="/chair.glb" alt="Oak chair" poster="/chair.webp" {...props} />,
  );
  return { root: container.firstElementChild as HTMLElement, container, ...rest };
};
const stage = () => screen.getByRole("img", { name: "Oak chair" });
const mouse = (x: number, timeStamp: number) => ({
  pointerId: 1,
  pointerType: "mouse",
  button: 0,
  clientX: x,
  clientY: 200,
  timeStamp,
});

describe("US-MOT-45 ModelStage", () => {
  it("is one image named by alt, with its poster until the model is ready", async () => {
    const { root } = show();
    const poster = root.querySelector("img");
    expect(stage()).toBeVisible();
    expect(poster).toHaveAttribute("src", "/chair.webp");
    // It is a picture of the same thing, so it isn't read a second time.
    expect(poster).toHaveAttribute("alt", "");
    expect(told.opened).toEqual([]);
    await showScene(root);
    expect(told.opened).toContain("/chair.glb");
  });

  it("turns slowly by itself and waits after a hand has turned it", async () => {
    const { root } = show();
    await showScene(root);
    await run(2);
    const from = shared().turn.yaw;
    await run(2);
    expect(shared().turn.yaw).toBeGreaterThan(from + 0.2);
    await userEvent.click(screen.getByRole("button", { name: "Rotate right" }));
    await run(1.5);
    const waits = shared().turn.yaw;
    await run(0.6);
    expect(shared().turn.yaw).toBeCloseTo(waits, 2);
    await run(4);
    expect(shared().turn.yaw).toBeGreaterThan(waits + 0.2);
  });

  it("turns with the arrow keys and with the Rotate left and Rotate right buttons", async () => {
    const { root } = show({ autoRotate: false });
    await showScene(root);
    const from = shared().turn.yaw;
    await userEvent.tab();
    expect(stage()).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await run(2);
    const right = shared().turn.yaw - from;
    expect(Math.abs(right)).toBeGreaterThan(0.2);
    await userEvent.click(screen.getByRole("button", { name: "Rotate left" }));
    await run(2);
    expect(shared().turn.yaw).toBeCloseTo(from, 1);
    await userEvent.click(screen.getByRole("button", { name: "Rotate right" }));
    await run(2);
    expect(shared().turn.yaw - from).toBeCloseTo(right, 1);
  });

  it("turns with a drag, and Reset view or a double click brings the first view back", async () => {
    const { root } = show({ autoRotate: false });
    await showScene(root);
    const from = shared().turn.yaw;
    const drag = async () => {
      fireEvent.pointerDown(stage(), mouse(200, 0));
      for (let x = 210; x <= 320; x += 10) fireEvent.pointerMove(stage(), mouse(x, x));
      await run(0.3);
      fireEvent.pointerUp(stage(), mouse(320, 900));
      expect(Math.abs(shared().turn.yaw - from)).toBeGreaterThan(0.3);
    };
    await drag();
    await userEvent.click(screen.getByRole("button", { name: "Reset view" }));
    await run(2);
    expect(shared().turn.yaw).toBeCloseTo(from, 2);
    await drag();
    fireEvent.doubleClick(stage());
    await run(2);
    expect(shared().turn.yaw).toBeCloseTo(from, 2);
  });

  it("zooms between 0.7 and 2 with Ctrl or Cmd and the wheel, a pinch and buttons", async () => {
    const { root } = show({ zoom: true });
    await showScene(root);
    const { view } = shared();
    // A plain wheel is the page's.
    expect(fireEvent.wheel(stage(), { deltaY: -300 })).toBe(true);
    expect(view.zoom).toBe(1);
    expect(fireEvent.wheel(stage(), { deltaY: -900, ctrlKey: true })).toBe(false);
    expect(view.zoom).toBe(2);
    fireEvent.wheel(stage(), { deltaY: 900, metaKey: true });
    expect(view.zoom).toBe(0.7);
    await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(view.zoom).toBeCloseTo(0.875);
    await userEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(view.zoom).toBeCloseTo(0.7);

    const finger = (pointerId: number, clientX: number) => ({
      pointerId,
      pointerType: "touch",
      button: 0,
      clientX,
      clientY: 200,
    });
    fireEvent.pointerDown(stage(), finger(1, 200));
    fireEvent.pointerDown(stage(), finger(2, 300));
    fireEvent.pointerMove(stage(), finger(2, 400));
    expect(view.zoom).toBeCloseTo(1.4);
    await userEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(view.zoom).toBe(1);
  });

  it("doesn't zoom unless it is asked to", async () => {
    const { root } = show();
    await showScene(root);
    expect(fireEvent.wheel(stage(), { deltaY: -900, ctrlKey: true })).toBe(true);
    expect(shared().view.zoom).toBe(1);
    expect(screen.queryByRole("button", { name: "Zoom in" })).toBeNull();
  });

  it("shows the poster with a progress ring while a model larger than 5 MB comes", async () => {
    let come = () => {};
    told.waits = new Promise((done) => {
      come = done;
    });
    const { root } = show();
    await act(async () => {
      for (const element of [root, ...root.querySelectorAll("*")]) observeScreen.show(element);
    });
    await vi.waitFor(() => expect(told.opened).toHaveLength(1));
    act(() => shared().progress(0.4, 8_000_000));
    expect(screen.getByRole("progressbar", { name: "Loading the model" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    expect(root.querySelector("img")).toHaveAttribute("src", "/chair.webp");
    come();
    await showScene(root);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("shows no ring for a small model that comes at once", async () => {
    told.waits = new Promise(() => {});
    const { root } = show();
    await act(async () => {
      for (const element of [root, ...root.querySelectorAll("*")]) observeScreen.show(element);
    });
    await vi.waitFor(() => expect(told.opened).toHaveLength(1));
    act(() => shared().progress(0.4, 280_000));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("takes only .glb and .gltf files, and says so in the console", async () => {
    const { createModel } =
      await vi.importActual<typeof import("./model-stage.engine")>("./model-stage.engine");
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const given = { shared: {}, renderer: {}, scene: {}, host: document.body };
    await expect(
      createModel(given as unknown as Stage<ModelShared>, {
        ...settings(),
        src: "/chair.fbx",
      }),
    ).rejects.toThrow();
    expect(said).toHaveBeenCalledWith("Use a .glb or .gltf file.");
  });

  it("is its poster under reduced motion, without WebGL2 and with its context lost", async () => {
    systemReduces(true);
    const reduced = show();
    await act(async () => observeScreen.show(reduced.root));
    expect(reduced.root.querySelector("img")).toBeVisible();
    expect(reduced.root.querySelector("canvas")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(told.opened).toEqual([]);
    reduced.unmount();
    systemReduces(false);

    startScene({ webgl: false });
    const without = show();
    await act(async () => observeScreen.show(without.root));
    expect(without.root.querySelector("img")?.className).not.toContain("invisible");
    expect(told.opened).toEqual([]);
    without.unmount();

    startScene();
    const lost = show();
    await showScene(lost.root);
    await loseContext(lost.root);
    expect(lost.root.querySelector('[data-part="canvas"]')).toHaveAttribute("data-state", "failed");
    expect(lost.root.querySelector("img")?.className).not.toMatch(/invisible|opacity-0/);
    // Nothing is left that would seem to turn a still picture.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stops with Pause, off screen and in a hidden tab", async () => {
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
    await run(7);
    expect(waitsToDraw()).toBe(false);
    expect(settings().paused).toBe(true);
  });

  it("tells the scene the light and every other setting, and changes them with each preset", async () => {
    const seen = new Set<string>();
    for (const preset of Object.keys(modelStagePresets)) {
      const { root, unmount } = show({ preset: preset as ModelStageProps["preset"] });
      await showScene(root);
      seen.add(JSON.stringify(settings()));
      unmount();
    }
    expect(seen.size).toBe(4);
    const { root, rerender } = show();
    await showScene(root);
    for (const light of ["studio", "dawn", "dusk", "lamp"] as const) {
      rerender(<ModelStage src="/chair.glb" alt="Oak chair" poster="/chair.webp" light={light} />);
      expect(settings().light).toBe(light);
    }
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ zoom: true });
    expect((await axe(container)).violations).toEqual([]);
  });
});
