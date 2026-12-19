import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { recordGl } from "../../test/gl";
import { ImageRipple } from ".";
import { createImageRipple } from "./image-ripple.engine";
import { imageRipplePresets } from "./presets";
import type { ImageRippleLook } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-46 ImageRipple", () => {
  it("keeps the real image, with its alt text, under a hidden drawing", async () => {
    const { container } = render(<ImageRipple src="/tank.webp" alt="The temple tank" />);
    expect(screen.getByRole("img", { name: "The temple tank" })).toHaveAttribute(
      "src",
      "/tank.webp",
    );
    expect(container.querySelector("canvas")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it('ripples a real heading with target="text"', () => {
    render(<ImageRipple target="text" text="Vanakkam" as="h1" />);
    expect(screen.getByRole("heading", { level: 1, name: "Vanakkam" })).toBeVisible();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the plain image with reduced motion, and without WebGL2", async () => {
    systemReduces(true);
    const { unmount, container } = render(<ImageRipple src="/a.webp" alt="A tank" />);
    expect(container.querySelector("canvas")).toBeNull();
    unmount();
    systemReduces(false);
    const error = vi.spyOn(console, "error");
    render(<ImageRipple data-testid="box" src="/a.webp" alt="A tank" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    await waitFor(() => expect(screen.getByRole("img")).toHaveAttribute("data-fallback"));
    expect(screen.getByTestId("box").querySelector("canvas")).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it("ripples where the pointer moves and settles within 1.2 s", () => {
    const log = recordGl();
    const root = document.createElement("div");
    root.dataset.slot = "image-ripple";
    root.innerHTML = '<span data-ripple="">Words</span><canvas></canvas>';
    const painter = createImageRipple(root.querySelector("canvas") as HTMLCanvasElement);
    const pointer = { x: 10, y: 10, vx: 0, vy: 0, inside: true };
    const settings: ImageRippleLook = {
      target: "text",
      src: "",
      text: "Words",
      style: "ripple",
      strength: 1,
      size: 160,
    };
    const scene = {
      settings,
      width: 400,
      height: 200,
      ratio: 1,
      pointer,
      still: false,
      palette: {},
    };
    const step = (seconds: number) => {
      painter?.advance(seconds, scene as never);
      painter?.draw(scene as never);
    };
    step(0.02);
    expect(root).toHaveAttribute("data-rippling");
    pointer.x = 60;
    step(0.02);
    expect(painter?.save()).toMatchObject({ drops: [{ x: 60 }, { x: 10 }] });
    pointer.inside = false;
    step(1.1);
    expect(root).toHaveAttribute("data-rippling");
    step(0.11);
    expect(root).not.toHaveAttribute("data-rippling");
    // One empty frame, then none.
    const draws = log.draws;
    step(1);
    expect(log.draws).toBe(draws);
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(imageRipplePresets)).toEqual([
      "temple-tank",
      "tiled-pool",
      "monsoon-glass",
      "signboard",
    ]);
    expect(Object.values(imageRipplePresets)[0]).toEqual({});
  });
});
