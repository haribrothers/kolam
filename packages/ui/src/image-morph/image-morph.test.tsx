import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { BackgroundPainter, BackgroundScene } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { recordGl } from "../../test/gl";
import { quietZoneDefaults } from "../../test/quiet";
import { ImageMorph } from ".";
import { controls } from "./controls";
import { createBend } from "./image-morph-bend.engine";
import { createMelt } from "./image-morph-melt.engine";
import { createRipple } from "./image-morph-ripple.engine";
import { createWhirl } from "./image-morph-whirl.engine";
import { createWipe } from "./image-morph-wipe.engine";
import { controlsByTransition } from "./looks";
import { imageMorphHomes, imageMorphPresets } from "./presets";
import type { ImageMorphLook } from "./styles";

const images = [
  { src: "/a.webp", alt: "The gate", title: "Gopuram", ground: "chart-2" as const },
  { src: "/b.webp", alt: "The tank", title: "Kulam" },
  { src: "/c.webp", alt: "The hall", title: "Mandapam" },
];
type Transition = ImageMorphLook["transition"];
const engines = {
  melt: createMelt,
  wipe: createWipe,
  bend: createBend,
  ripple: createRipple,
  whirl: createWhirl,
};
const transitions = Object.keys(engines) as Transition[];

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

/** A painter on a 400 × 300 slideshow of three slides, with its own clock. */
function painterFor(transition: Transition) {
  const log = recordGl();
  const root = document.createElement("section");
  root.dataset.slot = "image-morph";
  root.innerHTML =
    '<div data-slide=""><img></div><div data-slide=""><img></div><div data-slide=""><img></div><canvas></canvas>';
  document.body.append(root);
  for (const image of root.querySelectorAll("img"))
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: 400 },
      naturalHeight: { value: 300 },
    });
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  // A built page writes the token in seconds.
  canvas.style.setProperty("--duration-slower", ".48s");
  Object.assign(canvas, { width: 400, height: 300 });
  const painter = engines[transition](canvas) as BackgroundPainter<ImageMorphLook>;
  const settings: ImageMorphLook = {
    transition,
    duration: 1,
    strength: 1,
    scale: 1.5,
    fringe: 0.3,
    idleDrift: 0,
    seed: 7,
    dragPull: 1,
    shine: 0.6,
    index: 0,
    count: 3,
    loop: true,
    way: 1,
  };
  const scene: BackgroundScene<ImageMorphLook> = {
    settings,
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [90, 90, 90],
      dark: false,
      colors: [],
    },
    width: 400,
    height: 300,
    ratio: 1,
    rtl: false,
    still: false,
    coarse: false,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    quiet: { props: quietZoneDefaults, rects: [] },
  };
  const step = (seconds: number) => {
    painter.advance(seconds, scene);
    painter.draw(scene);
    return log.draws;
  };
  return { painter, scene, settings, log, root, step };
}

describe("US-MOT-46 ImageMorph", () => {
  it("is a named slideshow that reads out only the image on show", async () => {
    const { container } = render(<ImageMorph images={images} label="Temple photos" />);
    expect(screen.getByRole("region", { name: "Temple photos" })).toBeVisible();
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(shown()).toBe("The gate");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("turns by button and goes round, and says which image is on show", () => {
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

  it("stops at the ends without a loop", () => {
    render(<ImageMorph images={images} loop={false} />);
    expect(screen.getByRole("button", { name: "Previous image" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(screen.getByRole("button", { name: "Next image" })).toBeDisabled();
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

  it("shows dots, captions and a pause button when asked", () => {
    render(<ImageMorph images={images} dots captions autoplay />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 3" }));
    expect(shown()).toBe("The hall");
    expect(screen.getByText("Mandapam")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Pause slideshow" }));
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeVisible();
  });

  it("gives bend slides their title, their image and their own ground", () => {
    const { container } = render(
      <ImageMorph images={images} transition="bend" groundColor="chart-4" />,
    );
    const slides = container.querySelectorAll<HTMLElement>("[data-slide]");
    expect(slides[0]?.querySelector("[data-title]")).toHaveTextContent("Gopuram");
    expect(slides[0]?.style.background).toContain("var(--chart-2");
    expect(slides[1]?.style.background).toContain("var(--chart-4");
    expect(slides[0]?.querySelector("img")).toBeVisible();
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
    const region = screen.getByRole("region");
    expect(region).toHaveAttribute("data-still");
    expect(region.style.getPropertyValue("--morph-length")).toBe("var(--duration-slower)");
    expect(container.querySelector("[data-current]")).toHaveClass("transition-opacity");
    unmount();
    systemReduces(false);
    render(<ImageMorph images={images} />);
    act(() => observeScreen.show(screen.getByRole("region")));
    await waitFor(() =>
      expect(container.ownerDocument.querySelector("[data-fallback]")).not.toBeNull(),
    );
  });

  it("offers at least 2 presets for each transition, each on the controls' steps", () => {
    const named = Object.values(imageMorphPresets).map(
      (preset: Partial<ImageMorphLook>) => preset.transition ?? "melt",
    );
    for (const transition of transitions) {
      expect(named.filter((one) => one === transition).length, transition).toBeGreaterThanOrEqual(
        2,
      );
      expect(named[Object.keys(imageMorphPresets).indexOf(imageMorphHomes[transition])]).toBe(
        transition,
      );
    }
    expect(Object.values(imageMorphPresets)[0]).toEqual({});
    for (const [name, preset] of Object.entries(imageMorphPresets))
      expect(controls.safeParse(preset).success, name).toBe(true);
    expect(controlsByTransition.bend).toEqual(
      expect.arrayContaining(["dragPull", "shine", "groundColor"]),
    );
    expect(controlsByTransition.melt).not.toContain("dragPull");
  });

  it.each(transitions)(
    "%s draws the change for as long as the slower duration, then uncovers the slide",
    async (transition) => {
      const { settings, step, log, root } = painterFor(transition);
      expect(step(0.1)).toBe(0);
      for (let frame = 0; frame < 3; frame++) {
        await Promise.resolve();
        step(0.1);
      }
      settings.index = 1;
      expect(step(0)).toBe(1);
      step(0.24);
      expect(log.uniforms.uDone?.[0]).toBeCloseTo(0.5);
      step(0.25);
      const draws = log.draws;
      step(0.1);
      expect(log.draws).toBe(draws);
      expect(root.style.getPropertyValue("--morph-length")).toBe("0.48s");
      root.remove();
    },
  );

  it("bend follows the hand, runs on past a third and springs back short of it", () => {
    const { painter, scene, step, log, root } = painterFor("bend");
    const turned = vi.fn();
    root.addEventListener("morph-turn", (event) => turned((event as CustomEvent<number>).detail));
    const drag = (to: number) => {
      expect(painter.press?.(380, 150, scene)).toBe(true);
      Object.assign(scene.pointer, { x: 380, inside: true });
      step(0.02);
      for (let x = 380; x >= to; x -= 20) {
        scene.pointer.x = x;
        step(0.02);
      }
    };
    drag(300);
    // 80 px of a 400 px box: a fifth of the way, exactly where the hand is.
    expect(log.uniforms.uDone?.[0]).toBeCloseTo(0.2);
    painter.letGo?.(scene);
    for (let i = 0; i < 30; i++) step(0.02);
    expect(turned).not.toHaveBeenCalled();
    expect((painter.save() as { state: string }).state).toBe("rest");
    drag(200);
    expect(log.uniforms.uDone?.[0]).toBeCloseTo(0.45);
    painter.letGo?.(scene);
    expect(turned).toHaveBeenCalledWith(1);
    root.remove();
  });
});
