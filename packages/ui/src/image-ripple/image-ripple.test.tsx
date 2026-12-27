import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { BackgroundPainter, BackgroundScene } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { recordGl } from "../../test/gl";
import { quietZoneDefaults } from "../../test/quiet";
import { ImageRipple } from ".";
import { controls } from "./controls";
import { createGrid } from "./image-ripple-grid.engine";
import { createRipple } from "./image-ripple-ripple.engine";
import { createText } from "./image-ripple-text.engine";
import { createTurbulence } from "./image-ripple-turbulence.engine";
import { controlsByStyle, controlsWith } from "./looks";
import { imageRippleHomes, imageRipplePresets } from "./presets";
import { type ImageRippleLook, imageRippleDefaults } from "./styles";

type Kind = keyof typeof imageRippleHomes;
const engines = {
  ripple: createRipple,
  grid: createGrid,
  turbulence: createTurbulence,
  text: createText,
};
const kinds = Object.keys(engines) as Kind[];

/** The look a style opens with: its own preset over the defaults. */
const home = (kind: Kind): ImageRippleLook =>
  ({
    ...imageRippleDefaults,
    ...imageRipplePresets[imageRippleHomes[kind]],
    ...(kind === "text" ? {} : { style: kind }),
  }) as ImageRippleLook;

/** A painter on a 400 × 200 box whose picture is ready, with its own clock. */
function painterFor(kind: Kind, look: Partial<ImageRippleLook> = {}) {
  const log = recordGl();
  vi.stubGlobal("createImageBitmap", () => Promise.resolve({ width: 480, height: 480 }));
  const root = document.createElement("div");
  root.dataset.slot = "image-ripple";
  root.innerHTML =
    kind === "text"
      ? '<span data-ripple="">Monsoon</span><canvas></canvas>'
      : '<img data-ripple="" alt="" src="/shore.webp"><canvas></canvas>';
  const image = root.querySelector("img");
  if (image) {
    Object.defineProperty(image, "naturalWidth", { value: 480 });
    Object.defineProperty(image, "naturalHeight", { value: 480 });
    Object.defineProperty(image, "complete", { value: true });
    Object.defineProperty(image, "currentSrc", { value: "/shore.webp" });
  }
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  Object.assign(canvas, { width: 400, height: 200 });
  const painter = engines[kind](canvas) as BackgroundPainter<ImageRippleLook>;
  const scene: BackgroundScene<ImageRippleLook> = {
    settings: { ...home(kind), ...look },
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [90, 90, 90],
      dark: false,
      colors: [
        [240, 180, 40],
        [20, 150, 140],
      ],
    },
    width: 400,
    height: 200,
    ratio: 1,
    rtl: false,
    still: false,
    coarse: false,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    quiet: { props: quietZoneDefaults, rects: [] },
  };
  const play = (seconds: number) => {
    for (let step = 0; step < Math.round(seconds * 50); step++) {
      painter.advance(0.02, scene);
      painter.draw(scene);
    }
    return log.uniforms;
  };
  return { painter, scene, log, root, play };
}

/** Lets the picture's pixels arrive. */
const decoded = () => new Promise((done) => setTimeout(done, 0));

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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

  it('bends a real heading with target="text", in a theme colour', () => {
    render(<ImageRipple target="text" text="Vanakkam" as="h1" color="chart-1" />);
    const heading = screen.getByRole("heading", { level: 1, name: "Vanakkam" });
    expect(heading).toBeVisible();
    expect(heading.style.color).toContain("var(--chart-1");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the plain image with reduced motion, and without WebGL2", async () => {
    systemReduces(true);
    const { unmount, container } = render(
      <ImageRipple data-testid="box" src="/a.webp" alt="A tank" />,
    );
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByTestId("box")).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    const error = vi.spyOn(console, "error");
    render(<ImageRipple data-testid="box" src="/a.webp" alt="A tank" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    await waitFor(() => expect(screen.getByRole("img")).toHaveAttribute("data-fallback"));
    expect(screen.getByTestId("box").querySelector("canvas")).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it("stops off screen and when paused", () => {
    const { rerender } = render(<ImageRipple data-testid="box" src="/a.webp" alt="" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<ImageRipple data-testid="box" src="/a.webp" alt="" paused />);
    expect(box()).toHaveAttribute("data-paused");
  });

  it("shows the style its prop or its preset names", () => {
    const { rerender } = render(<ImageRipple data-testid="box" src="/a.webp" alt="" />);
    const shown = () => screen.getByTestId("box").dataset.rippleStyle;
    expect(shown()).toBe("ripple");
    rerender(<ImageRipple data-testid="box" src="/a.webp" alt="" style="grid" />);
    expect(shown()).toBe("grid");
    rerender(<ImageRipple data-testid="box" src="/a.webp" alt="" preset="kite-paper" />);
    expect(shown()).toBe("turbulence");
    rerender(<ImageRipple data-testid="box" preset="cinema-hoarding" />);
    expect(shown()).toBe("text");
  });

  it("offers at least 2 presets for each style and for words, each on the controls' steps", () => {
    const named = Object.values(imageRipplePresets).map((preset: Partial<ImageRippleLook>) =>
      preset.target === "text" ? "text" : (preset.style ?? "ripple"),
    );
    for (const kind of kinds) {
      expect(named.filter((one) => one === kind).length, kind).toBeGreaterThanOrEqual(2);
      expect(named[Object.keys(imageRipplePresets).indexOf(imageRippleHomes[kind])]).toBe(kind);
    }
    expect(Object.values(imageRipplePresets)[0]).toEqual({});
    const { src: _src, ...tuned } = imageRippleDefaults;
    expect(controls.parse({})).toMatchObject(tuned);
    for (const [name, preset] of Object.entries(imageRipplePresets))
      expect(controls.safeParse(preset).success, name).toBe(true);
  });

  it("gives the playground only the controls each style uses", () => {
    expect(controlsByStyle.ripple).toEqual(
      expect.arrayContaining(["brushSize", "swirl", "rings", "glint"]),
    );
    expect(controlsByStyle.ripple).not.toContain("cells");
    expect(controlsByStyle.grid).toEqual(
      expect.arrayContaining(["cells", "mode", "softness", "pointerSize"]),
    );
    expect(controlsByStyle.grid).not.toContain("brushSize");
    expect(controlsByStyle.turbulence).toEqual(
      expect.arrayContaining(["fray", "reach", "travel", "tilt", "radius", "seed", "flow"]),
    );
    expect(controlsByStyle.turbulence).not.toContain("mode");
    for (const shared of [
      "strength",
      "recovery",
      "fringe",
      "idle",
      "trigger",
      "clickEffect",
      "entrance",
    ])
      for (const style of ["ripple", "grid", "turbulence"])
        expect(controlsByStyle[style], style).toContain(shared);
    expect(controlsWith.lens).toEqual({ prop: "target", values: ["text"] });
    expect(controlsWith.cells).toEqual({ prop: "target", values: ["image"] });
  });

  it.each(kinds)("%s answers the pointer, then heals and stops drawing", async (kind) => {
    const { scene, root, play, log } = painterFor(kind, { entrance: false, idle: 0, warp: 0 });
    play(0.02);
    await decoded();
    play(0.5);
    if (kind !== "turbulence") expect(root).not.toHaveAttribute("data-rippling");
    Object.assign(scene.pointer, { x: 100, y: 100, vx: 400, inside: true });
    for (let x = 100; x < 300; x += 10) {
      scene.pointer.x = x;
      play(0.02);
    }
    expect(root).toHaveAttribute("data-rippling");
    const moving = JSON.stringify(log.uniforms);
    Object.assign(scene.pointer, { vx: 0, inside: false });
    play(3);
    expect(JSON.stringify(log.uniforms)).not.toBe(moving);
    // The torn card keeps a fine fringe creeping at rest; the others draw nothing more.
    if (kind === "turbulence") expect(root).toHaveAttribute("data-rippling");
    else {
      expect(root).not.toHaveAttribute("data-rippling");
      const draws = log.draws;
      play(1);
      expect(log.draws).toBe(draws);
    }
  });

  it("tears more the faster the pointer moves, and heals within about a second", async () => {
    const { scene, play, painter } = painterFor("turbulence", { entrance: false });
    play(0.02);
    await decoded();
    play(1);
    const torn = () => (painter.save() as { moment: { torn: number } }).moment.torn;
    const rest = torn();
    Object.assign(scene.pointer, { x: 200, y: 100, vx: 1500, inside: true });
    play(0.3);
    const fast = torn();
    expect(fast).toBeGreaterThan(rest + 0.3);
    Object.assign(scene.pointer, { vx: 0, inside: false });
    play(1);
    expect(torn()).toBeLessThan(rest + (fast - rest) * 0.1);
  });

  it.each(["grid", "text"] as const)("%s keeps only the last three clicks", async (kind) => {
    const { painter, play } = painterFor(kind, { trigger: "both", entrance: false });
    play(0.02);
    await decoded();
    for (let i = 0; i < 5; i++) {
      painter.press?.(50 + i * 40, 100, { x: 0, y: 0 } as never);
      play(0.04);
    }
    const saved = painter.save() as { moment: { rings: { x: number }[] } };
    expect(saved.moment.rings.map(({ x }) => Math.round(x))).toEqual([130, 170, 210]);
  });

  it("moves only on a click with the click trigger", async () => {
    const { scene, root, play, painter } = painterFor("ripple", {
      trigger: "click",
      idle: 0,
      entrance: false,
    });
    play(0.02);
    await decoded();
    Object.assign(scene.pointer, { x: 200, y: 100, vx: 400, inside: true });
    play(0.3);
    expect(root).not.toHaveAttribute("data-rippling");
    painter.press?.(200, 100, { x: 0, y: 0 } as never);
    play(0.04);
    expect(root).toHaveAttribute("data-rippling");
  });

  it("draws the grid's blocks out of line by whole cells, back one after another", async () => {
    const { scene, play, painter } = painterFor("grid", { entrance: false, mode: "push" });
    play(0.02);
    await decoded();
    Object.assign(scene.pointer, { x: 200, y: 100, vx: 200, inside: true });
    play(0.3);
    const blocks = () => (painter.save() as { moment: { shift: number[]; across: number } }).moment;
    expect(blocks().across).toBe(15);
    const moved = () => blocks().shift.filter((one) => one !== 0).length;
    const out = moved();
    expect(out).toBeGreaterThan(4);
    Object.assign(scene.pointer, { inside: false });
    play(0.7);
    // Some are back while others still wait their turn.
    expect(moved()).toBeGreaterThan(0);
    expect(moved()).toBeLessThan(out);
  });
});
