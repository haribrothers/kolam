import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { CreatePainter } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { Fluid, type FluidHandle } from ".";
import { controls } from "./controls";
import { rangoliOf } from "./fluid.engine";
import { createChrome } from "./fluid-chrome.engine";
import { createEther } from "./fluid-ether.engine";
import { createFerro } from "./fluid-ferro.engine";
import { createHeat } from "./fluid-heat.engine";
import { createMolten } from "./fluid-molten.engine";
import { createRangoli } from "./fluid-rangoli.engine";
import { controlsByLook } from "./looks";
import { fluidHomes, fluidPresets } from "./presets";
import type { FluidLook } from "./styles";

const engines: Record<FluidLook["look"], CreatePainter<FluidLook>> = {
  ether: createEther,
  molten: createMolten,
  chrome: createChrome,
  ferro: createFerro,
  heat: createHeat,
  rangoli: createRangoli,
};
const looks = Object.keys(engines) as FluidLook["look"][];
/** The looks drawn by one shader rather than by a simulation. */
const shaderLooks = ["molten", "chrome", "ferro", "heat"] as const;

/** A look at work with the settings of the preset made for it. */
const at = (
  look: FluidLook["look"],
  more: Partial<FluidLook> = {},
  around?: Parameters<typeof shaderAt<FluidLook>>[3],
) => {
  const home = fluidPresets[fluidHomes[look]] as Partial<FluidLook>;
  return shaderAt(engines[look], controls, { ...home, look, ...more }, around);
};
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true };

beforeEach(() => {
  stubCanvas();
  vi.stubGlobal("Path2D", class {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

describe("US-MOT-57 Fluid", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <Fluid data-testid="box">
        <h2>Colour on the water at dusk</h2>
      </Fluid>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none!", "-z-10");
    expect(screen.getByRole("heading", { name: "Colour on the water at dusk" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<Fluid data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<Fluid data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 7 presets, the first of them its defaults, and one made for each look", () => {
    expect(Object.keys(fluidPresets)).toEqual([
      "lotus-pond",
      "lamp-oil",
      "silver-vessel",
      "lodestone",
      "summer-road",
      "temple-tank",
      "holi",
    ]);
    expect(fluidPresets["lotus-pond"]).toEqual({});
    for (const look of looks) {
      const home: { look?: string } = fluidPresets[fluidHomes[look]];
      expect(home.look ?? "ether", look).toBe(look);
    }
  });

  it("shows the look its prop or its preset names, and glowing liquid with neither", () => {
    const { rerender } = render(<Fluid data-testid="box" />);
    const shown = () => screen.getByTestId("box").dataset.fluid;
    expect(shown()).toBe("ether");
    rerender(<Fluid preset="lodestone" data-testid="box" />);
    expect(shown()).toBe("ferro");
    rerender(<Fluid preset="lodestone" look="heat" data-testid="box" />);
    expect(shown()).toBe("heat");
  });

  it("only the rangoli look starts with a rangoli, unless it is asked for", () => {
    for (const [name, preset] of Object.entries(fluidPresets)) {
      const { look = "ether", start = "none" }: { look?: string; start?: string } = preset;
      expect(start === "rangoli", name).toBe(look === "rangoli");
    }
    expect(controls.parse({}).start).toBe("none");
    // The looks without a start have no such control either.
    for (const look of shaderLooks) expect(controlsByLook[look]).not.toContain("start");
    expect(controlsByLook.ether).toContain("start");
    expect(controlsByLook.rangoli).toContain("start");
  });

  it("names only controls it has, and leaves none without a look", () => {
    const names = Object.keys(controls.shape).sort();
    expect([...new Set(Object.values(controlsByLook).flat())].sort()).toEqual(names);
    for (const look of looks)
      expect(new Set(controlsByLook[look]).size, look).toBe(controlsByLook[look]?.length);
  });

  it("puts its controls under the seven headings, each heading once", () => {
    const groups = Object.values(controls.shape).map(
      (control) => (control.meta() as { group: string }).group,
    );
    const headings = groups.filter((group, i) => group !== groups[i - 1]);
    expect(headings).toEqual(["Look", "Colour", "Flow", "Light", "Pointer", "Text", "Entrance"]);
  });

  it("shows a still CSS version in each look's colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    for (const look of looks) {
      const { unmount } = render(<Fluid look={look} color1="chart-2" data-testid="box" />);
      const box = screen.getByTestId("box");
      act(() => observeScreen.show(box));
      await waitFor(() => expect(box.querySelector("[data-fallback]"), look).not.toBeNull());
      expect(box.querySelector("canvas"), look).toBeNull();
      const { style } = box.querySelector("[data-fallback]") as HTMLElement;
      expect(style.backgroundImage + style.background, look).toContain("var(--chart-2");
      unmount();
    }
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("draws the same rangoli, still, in its own colours without WebGL2", async () => {
    render(<Fluid look="rangoli" color1="chart-3" data-testid="box" />);
    act(() => observeScreen.show(screen.getByTestId("box")));
    await waitFor(() => expect(screen.getByTestId("box").querySelector("svg path")).not.toBeNull());
    const paths = [...screen.getByTestId("box").querySelectorAll<SVGPathElement>("svg path")];
    expect(paths[1]?.style.stroke).toBe("var(--chart-3, var(--accent))");
    expect(paths[1]?.getAttribute("d")).toBe(rangoliOf(108, 100, 100).line);
  });

  it("lays the same rangoli for a seed, and others for other seeds", () => {
    const line = (seed: number) => rangoliOf(seed, 800, 400).line;
    expect(line(108)).toBe(line(108));
    expect(new Set([1, 2, 3, 4, 5].map(line)).size).toBe(5);
  });

  it("gives its box a splash through the ref, which does nothing where it can't move", () => {
    const ref = createRef<FluidHandle>();
    render(<Fluid ref={ref} data-testid="box" />);
    expect(ref.current).toBe(screen.getByTestId("box"));
    expect(() => ref.current?.splash({ x: 10, y: 10 })).not.toThrow();
    expect(() => ref.current?.splash()).not.toThrow();
  });

  it("covers the window with area page, lets clicks through and still hears the pointer", () => {
    render(
      <>
        <button type="button">Book</button>
        <p>Words on the page</p>
        <Fluid area="page" data-testid="box">
          <b>On top</b>
        </Fluid>
      </>,
    );
    const box = screen.getByTestId("box");
    expect(box).toHaveClass("fixed", "inset-0", "pointer-events-none");
    const heard = vi.fn();
    box.addEventListener("pointerdown", heard);
    fireEvent.pointerDown(screen.getByText("Words on the page"));
    expect(heard).toHaveBeenCalledTimes(1);
    // A press on one of the page's own buttons is the button's, and one inside is heard once.
    fireEvent.pointerDown(screen.getByRole("button", { name: "Book" }));
    expect(heard).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(screen.getByText("On top"));
    expect(heard).toHaveBeenCalledTimes(2);
  });
});

describe("US-MOT-57 what each look draws", () => {
  it("draws every look, the first frame and the still one, inside the limits of its shader", () => {
    for (const look of looks) {
      const moving = at(look);
      moving.painter.prepare?.(moving.scene);
      const first = moving.play(0.02);
      expect(Object.keys(first).length, look).toBeGreaterThan(10);
      for (const [name, value] of Object.entries(first))
        expect(value.every(Number.isFinite), `${look} ${name}`).toBe(true);
      vi.restoreAllMocks();
      stubCanvas();
      const still = at(look, {}, { still: true });
      still.painter.prepare?.(still.scene);
      still.painter.draw(still.scene);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });

  it("moves on with time and speed, and stays where it is while nothing advances it", () => {
    for (const look of shaderLooks) {
      const { play } = at(look, { speed: 2 });
      const [before = 0] = play(0.02).uTime ?? [];
      const [after = 0] = play(1).uTime ?? [];
      expect(after - before, look).toBeCloseTo(2, 1);
      expect(play(0).uTime, look).toEqual([after]);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });

  it("touches the places the pointer passed, which cool once it leaves", () => {
    for (const look of shaderLooks) {
      const { play, scene } = at(look);
      scene.pointer = pointer;
      const heat = () => {
        const trail = play(0.5).uTrail ?? [];
        return trail.filter((_, i) => i % 4 === 2).reduce((sum, one) => sum + one, 0);
      };
      const touched = heat();
      expect(touched, look).toBeGreaterThan(0.5);
      scene.pointer = { ...pointer, inside: false };
      for (let i = 0; i < 10; i++) heat();
      expect(heat(), look).toBeLessThan(touched * 0.1);
      scene.pointer = pointer;
      scene.settings = { ...scene.settings, followPointer: false };
      for (let i = 0; i < 8; i++) heat();
      expect(heat(), look).toBeLessThan(0.05);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });

  it("splashes where it is clicked and from a button, but never in a burst", () => {
    for (const look of shaderLooks) {
      const { play, painter, scene } = at(look, { splashSize: 1.5 });
      const waves = () => {
        const all = play(0.02).uWaves ?? [];
        return [0, 1, 2, 3].map((i) => all.slice(i * 4, i * 4 + 4)).filter(([, , age]) => age);
      };
      expect(waves(), look).toEqual([]);
      painter.press?.(200, 100, scene);
      painter.press?.(210, 100, scene);
      const [first, ...others] = waves();
      expect(others, look).toEqual([]);
      expect([first?.[0], first?.[1], first?.[3]], look).toEqual([0.5, 0.25, 1.5]);
      play(0.5);
      painter.act?.("splash", scene);
      expect(waves(), look).toHaveLength(2);
      play(6);
      expect(waves(), look).toEqual([]);
      scene.settings = { ...scene.settings, clickSplash: false };
      painter.press?.(200, 100, scene);
      expect(waves(), look).toEqual([]);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });

  it("gives every option of a one-shader look a part in its drawing", () => {
    // What is set elsewhere: by the component, by the size of the canvas, or only over time.
    const elsewhere = /^(look|quality|area|ground|paused|quiet.*|entrance|clickSplash|start)$/;
    for (const look of shaderLooks) {
      const drawnWith = (more: Partial<FluidLook>) => {
        const { play, painter, scene } = at(look, more);
        scene.pointer = { ...pointer };
        play(0.3);
        scene.pointer = { ...pointer, x: 300 };
        painter.press?.(300, 100, scene);
        const uniforms = structuredClone(play(0.1));
        const colors = painter.colors(scene.settings).join();
        vi.restoreAllMocks();
        stubCanvas();
        return JSON.stringify([uniforms, colors]);
      };
      const plain = drawnWith({});
      const settings: Record<string, unknown> = {
        ...controls.parse({}),
        ...fluidPresets[fluidHomes[look]],
      };
      for (const name of controlsByLook[look] ?? []) {
        if (elsewhere.test(name)) continue;
        const now = settings[name];
        const other = { number: Number(now) + 1, boolean: !now }[typeof now as "number"];
        const words: Record<string, string> = {
          warmth: "hot",
          drift: "left",
          flowTo: "up",
          source: "top",
        };
        const value = other ?? words[name] ?? "chart-1-of-mine";
        expect(drawnWith({ [name]: value }), `${look}: ${name}`).not.toBe(plain);
      }
    }
  });

  it("takes up where it stopped when its canvas is made again", () => {
    for (const look of shaderLooks) {
      const first = at(look);
      const [time] = first.play(1).uTime ?? [];
      const saved = first.painter.save?.();
      vi.restoreAllMocks();
      stubCanvas();
      const second = at(look);
      second.painter.restore?.(saved, second.scene);
      expect(second.play(0).uTime, look).toEqual([time]);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });
});

describe("US-MOT-57 a slow graphics card", () => {
  const share = ({ detail }: { detail?: unknown }, settings: FluidLook) =>
    typeof detail === "function" ? (detail(settings) as number) : (detail as number);
  /** A clock on which everything the card does takes `pace` ms. */
  const clock = (pace: number) => {
    let time = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      time += pace;
      return time;
    });
  };

  it("times each look before its first frame, and starts smaller only on a slow card", async () => {
    for (const look of looks) {
      const start = async (pace: number) => {
        const { painter, scene } = at(look);
        clock(pace);
        await painter.ready?.(scene.settings);
        painter.prepare?.(scene);
        const size = share(painter, scene.settings);
        vi.restoreAllMocks();
        stubCanvas();
        return size;
      };
      const [quick, slow] = [await start(1), await start(40)];
      expect(quick, look).toBe(1);
      expect(slow, look).toBeLessThanOrEqual(0.5);
    }
  });

  it("comes down while it runs when frames keep coming late, and not for one late frame", () => {
    for (const look of shaderLooks) {
      const { painter, scene } = at(look);
      const first = share(painter, scene.settings);
      painter.advance(0.1, scene);
      expect(share(painter, scene.settings), look).toBe(first);
      for (let frame = 0; frame < 30; frame++) painter.advance(0.08, scene);
      expect(share(painter, scene.settings), look).toBeLessThan(first);
      vi.restoreAllMocks();
      stubCanvas();
    }
    const { painter, scene, play } = at("ether");
    painter.prepare?.(scene);
    const cells = () => Math.round(1 / (play(0.02).uTexel?.[1] ?? 1));
    const first = cells();
    painter.advance(0.1, scene);
    expect(cells()).toBe(first);
    for (let frame = 0; frame < 30; frame++) painter.advance(0.08, scene);
    expect(cells()).toBeLessThan(first);
  });

  it("draws at most what its quality allows", () => {
    for (const look of shaderLooks) {
      const { painter, scene } = at(look);
      const sizes = (["low", "medium", "high"] as const).map((quality) =>
        share(painter, { ...scene.settings, quality }),
      );
      expect(sizes[0], look).toBeLessThan(sizes[1] ?? 0);
      expect(sizes[2], look).toBe(1);
      vi.restoreAllMocks();
      stubCanvas();
    }
  });
});
