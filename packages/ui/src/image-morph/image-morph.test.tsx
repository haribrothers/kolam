import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { recordGl } from "../../test/gl";
import { ImageMorph } from ".";
import { createImageMorph } from "./image-morph.engine";
import { imageMorphPresets } from "./presets";

const images = [
  { src: "/a.webp", alt: "The gate" },
  { src: "/b.webp", alt: "The tank" },
  { src: "/c.webp", alt: "The hall" },
];

beforeEach(() => {
  stubCanvas();
  vi.stubGlobal("createImageBitmap", () => Promise.resolve({ width: 400, height: 300 }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

const shown = () => screen.getByRole("img").getAttribute("alt");

describe("US-MOT-46 ImageMorph", () => {
  it("is a named slideshow that reads out only the image on show", async () => {
    const { container } = render(<ImageMorph images={images} label="Temple photos" />);
    expect(screen.getByRole("region", { name: "Temple photos" })).toBeVisible();
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(shown()).toBe("The gate");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("turns by button and goes round", () => {
    const onIndexChange = vi.fn();
    render(<ImageMorph images={images} onIndexChange={onIndexChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(shown()).toBe("The tank");
    expect(screen.getByText("Image 2 of 3: The tank")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous image" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous image" }));
    expect(shown()).toBe("The hall");
    expect(onIndexChange.mock.calls).toEqual([[1], [0], [2]]);
  });

  it("turns by arrow key, the other way round on right-to-left pages", () => {
    const { rerender } = render(<ImageMorph images={images} />);
    const next = () => screen.getByRole("button", { name: "Next image" });
    fireEvent.keyDown(next(), { key: "ArrowRight" });
    expect(shown()).toBe("The tank");
    rerender(<ImageMorph images={images} dir="rtl" className="" />);
    screen.getByRole("region").style.direction = "rtl";
    fireEvent.keyDown(next(), { key: "ArrowRight" });
    expect(shown()).toBe("The gate");
  });

  it("turns by a swipe, not by a press or a small move", () => {
    render(<ImageMorph images={images} />);
    const box = screen.getByRole("region");
    const drag = (from: number, to: number) => {
      fireEvent.pointerDown(box, { clientX: from });
      fireEvent.pointerUp(box, { clientX: to });
    };
    drag(200, 190);
    expect(shown()).toBe("The gate");
    drag(200, 100);
    expect(shown()).toBe("The tank");
    drag(100, 200);
    expect(shown()).toBe("The gate");
  });

  it("shows the image its index asks for, and no controls for one image", () => {
    const { rerender } = render(<ImageMorph images={images} index={2} />);
    expect(shown()).toBe("The hall");
    rerender(<ImageMorph images={images.slice(0, 1)} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("cross-fades over the slower duration with reduced motion, and without WebGL2", async () => {
    systemReduces(true);
    const { unmount, container } = render(<ImageMorph images={images} />);
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByRole("img")).toHaveClass("transition-opacity", "duration-slower");
    unmount();
    systemReduces(false);
    render(<ImageMorph images={images} />);
    act(() => observeScreen.show(screen.getByRole("region")));
    await waitFor(() => expect(screen.getByRole("img")).toHaveAttribute("data-fallback"));
  });

  it("draws the change for as long as the slower duration, then uncovers the real image", async () => {
    const log = recordGl();
    const root = document.createElement("div");
    root.dataset.slot = "image-morph";
    root.innerHTML = "<img><img><canvas></canvas>";
    document.body.append(root);
    // A built page writes the token in seconds.
    root.querySelector("canvas")?.style.setProperty("--duration-slower", ".48s");
    for (const image of root.querySelectorAll("img"))
      Object.defineProperties(image, {
        complete: { value: true },
        naturalWidth: { value: 400 },
        naturalHeight: { value: 300 },
      });
    const painter = createImageMorph(root.querySelector("canvas") as HTMLCanvasElement);
    const settings = { index: 0, way: 1, transition: "melt", strength: 1, scale: 1.5 };
    const scene = { settings, width: 400, height: 300, still: false };
    const step = (seconds: number) => {
      painter?.advance(seconds, scene as never);
      painter?.draw(scene as never);
      return log.draws;
    };
    expect(step(0.1)).toBe(0);
    for (let frame = 0; frame < 3; frame++) {
      await Promise.resolve();
      step(0.1);
    }
    settings.index = 1;
    expect(step(0)).toBe(1);
    expect(step(0.24)).toBe(2);
    expect(log.uniforms.uDone?.[0]).toBeCloseTo(0.5);
    expect(step(0.25)).toBe(2);
    root.remove();
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(imageMorphPresets)).toEqual([
      "wet-paint",
      "shore-wave",
      "fine-powder",
      "heat-haze",
    ]);
    expect(Object.values(imageMorphPresets)[0]).toEqual({});
  });
});
