import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { PulliField } from ".";
import { controls } from "./controls";
import { controlsByLens } from "./looks";
import { pulliFieldHomes, pulliFieldPresets } from "./presets";
import { createLens } from "./pulli-field.engine";
import {
  type PulliFieldLook,
  type PulliFieldProps,
  pulliLensDefaults,
  pulliLensStill,
  pulliLensWays,
} from "./styles";

afterEach(() => observeScreen.reset());

describe("US-MOT-09 PulliField", () => {
  it("draws a decorative dot grid behind its content", async () => {
    const { container } = render(
      <PulliField columns={5} rows={3} data-testid="field">
        <h2>Ship faster</h2>
      </PulliField>,
    );
    const field = screen.getByTestId("field");
    const grid = field.querySelector("[aria-hidden=true]");
    expect(grid?.children).toHaveLength(15);
    expect(screen.getByRole("heading", { name: "Ship faster" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("ripples out from the centre: each dot waits one --duration-fast per ring", () => {
    render(<PulliField columns={5} rows={3} data-testid="field" />);
    const dots = [...(screen.getByTestId("field").querySelectorAll("span") ?? [])];
    const ring = (index: number) => dots[index]?.style.getPropertyValue("--k-ring");
    expect(ring(7)).toBe("0");
    expect(ring(6)).toBe("1");
    expect(ring(0)).toBe("2");
    const classes = dots[0]?.className ?? "";
    expect(classes).toContain(
      "[--k-wait:calc(var(--duration-fast)*var(--k-ring)*var(--k-wave,1))]",
    );
    expect(classes).toContain("[animation-delay:var(--k-wait),");
    expect(classes).toContain("bg-[color:var(--k-dot,var(--faint-foreground))]");
    expect(classes).toContain("motion-reduce:animate-none");
  });

  it("crests in the accent colour and rests in the faint colour", () => {
    render(<PulliField data-testid="field" />);
    const keyframes = document.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("background-color:var(--k-crest,var(--accent))");
    expect(keyframes).toContain("background-color:var(--k-dot,var(--faint-foreground))");
    const field = screen.getByTestId("field");
    expect(field.style.getPropertyValue("--k-crest")).toBe("var(--accent)");
    expect(field.style.getPropertyValue("--k-dot")).toBe("var(--faint-foreground)");
  });

  it("draws 6 px dots by default, and dotSize sizes them from 2 to 12 px", () => {
    const { rerender } = render(<PulliField data-testid="field" />);
    const size = () => screen.getByTestId("field").style.getPropertyValue("--k-dot-size");
    expect(size()).toBe("6px");
    rerender(<PulliField dotSize={10} data-testid="field" />);
    expect(size()).toBe("10px");
    rerender(<PulliField dotSize={40} data-testid="field" />);
    expect(size()).toBe("12px");
    rerender(<PulliField dotSize={0} data-testid="field" />);
    expect(size()).toBe("2px");
  });

  it("never lets a dot grow past its cell, even at the crest", () => {
    render(<PulliField data-testid="field" />);
    const dot = screen.getByTestId("field").querySelector("span");
    // The size is capped at the cell's width and height, shrunk by the crest's 1.6× growth.
    expect(dot?.className).toContain(
      "w-[min(var(--k-dot-size,6px),100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)]",
    );
    expect(dot?.className).toContain("aspect-square");
    expect(screen.getByTestId("field").querySelector("[aria-hidden=true]")?.className).toContain(
      "[container-type:size]",
    );
    const keyframes = document.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("transform:scale(1.6)");
  });

  it("rests in another theme colour with dotColor, which the waves settle back to", () => {
    render(<PulliField dotSize={10} dotColor="muted-foreground" data-testid="field" />);
    const field = screen.getByTestId("field");
    expect(field.style.getPropertyValue("--k-dot")).toBe("var(--muted-foreground)");
    expect(field.style.getPropertyValue("--k-dot-size")).toBe("10px");
  });

  it.each([
    "faint-foreground",
    "muted-foreground",
    "border",
    "accent",
    "foreground",
    "chart-1",
    "chart-5",
  ] as const)("takes %s as its dot colour", (dotColor) => {
    render(<PulliField dotColor={dotColor} data-testid="field" />);
    expect(screen.getByTestId("field").style.getPropertyValue("--k-dot")).toBe(
      // A theme without this chart colour shows the accent.
      dotColor.startsWith("chart-") ? `var(--${dotColor}, var(--accent))` : `var(--${dotColor})`,
    );
  });

  it("crests in another theme colour with crest", () => {
    render(<PulliField crest="chart-2" data-testid="field" />);
    expect(screen.getByTestId("field").style.getPropertyValue("--k-crest")).toBe(
      "var(--chart-2, var(--accent))",
    );
  });

  it("stretches or shortens each wave with waveSpeed", () => {
    const { rerender } = render(<PulliField data-testid="field" />);
    const wave = () => screen.getByTestId("field").style.getPropertyValue("--k-wave");
    expect(wave()).toBe("1");
    rerender(<PulliField waveSpeed="slow" data-testid="field" />);
    expect(wave()).toBe("1.5");
    rerender(<PulliField waveSpeed="fast" data-testid="field" />);
    expect(wave()).toBe("0.5");
    const dot = screen.getByTestId("field").querySelector("span");
    expect(dot?.className).toContain("calc(var(--duration-loop)*2*var(--k-wave,1))");
  });

  it("plays only while on screen in a visible tab", () => {
    render(<PulliField data-testid="field" />);
    const field = screen.getByTestId("field");
    expect(field).toHaveAttribute("data-paused");
    act(() => observeScreen.show(field));
    expect(field).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(field).toHaveAttribute("data-paused");
  });

  it("holds still with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<PulliField data-testid="field" />);
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <PulliField data-testid="field" />
      </MotionConfig>,
    );
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
  });

  it("starts moving when a MotionConfig around it stops reducing motion", () => {
    const inConfig = (setting: "always" | "user") => (
      <MotionConfig reducedMotion={setting}>
        <PulliField data-testid="field" />
      </MotionConfig>
    );
    const { rerender } = render(inConfig("always"));
    expect(screen.getByTestId("field")).toHaveAttribute("data-still");
    rerender(inConfig("user"));
    expect(screen.getByTestId("field")).not.toHaveAttribute("data-still");
  });
});

const field = () => screen.getByTestId("field");
const dots = () => [...field().querySelectorAll<HTMLElement>(":scope > [aria-hidden] > span")];

/** jsdom has no layout: lays the dots out 20 px apart, each 6 px wide, in a 300 × 180 px field. */
function layOut(columns: number) {
  const place = (read: (index: number) => number) =>
    function (this: HTMLElement) {
      return this.dataset.slot || !this.parentElement
        ? 0
        : read([...this.parentElement.children].indexOf(this));
    };
  const spies = [
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get"),
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get"),
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(6),
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(6),
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(columns * 20),
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(180),
  ];
  spies[0]?.mockImplementation(place((index) => (index % columns) * 20 + 7));
  spies[1]?.mockImplementation(place((index) => Math.floor(index / columns) * 20 + 7));
}

describe("US-MOT-47 PulliField", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["pulli", "rounded-full"],
    ["line", "w-[max(1px,var(--k-dot-size,6px)/4)]"],
    ["slat", "w-[min(var(--k-dot-size,6px)*3,100cqw/var(--k-columns)/1.6)]"],
    ["square", "aspect-square"],
    ["pixel", "[animation-timing-function:steps(2,end)]"],
    ["glyph", "bg-clip-text"],
    ["shapes", "aspect-square"],
  ] as const)("draws its dots as %s", (shape, drawn) => {
    render(<PulliField shape={shape} data-testid="field" />);
    expect(dots()[0]?.className.split(" ")).toContain(drawn);
    expect(dots()).toHaveLength(135);
  });

  it("draws one character to a cell with shape glyph, in the dot colour", () => {
    render(<PulliField shape="glyph" glyphs="க+" columns={5} rows={3} data-testid="field" />);
    expect(
      dots()
        .slice(0, 4)
        .map((dot) => dot.textContent),
    ).toEqual(["க", "+", "க", "+"]);
    expect(dots()[0]?.className).toContain("bg-[color:var(--k-dot,var(--faint-foreground))]");
    expect(dots()[0]?.className).toContain("text-transparent");
    expect(field().querySelector("[aria-hidden]")?.textContent).toHaveLength(15);
  });

  it("takes turns between four forms with shape shapes", () => {
    render(<PulliField shape="shapes" data-testid="field" />);
    const forms = new Set(dots().map((dot) => dot.className));
    expect(forms.size).toBe(4);
  });

  it("lights each dot at a moment of its own with effect stipple, the same on every render", () => {
    const { unmount } = render(<PulliField effect="stipple" data-testid="field" />);
    const moments = () => dots().map((dot) => dot.style.getPropertyValue("--k-moment"));
    const first = moments();
    expect(new Set(first).size).toBeGreaterThan(100);
    expect(first.every((at) => Number(at) >= 0 && Number(at) < 1)).toBe(true);
    expect(dots()[0]?.className).toContain(
      "[--k-wait:calc(var(--duration-loop)*-2*var(--k-moment)*var(--k-wave,1))]",
    );
    unmount();
    render(<PulliField effect="stipple" data-testid="field" />);
    expect(moments()).toEqual(first);
  });

  it("sends a ring out from a click, and starts it again on the next", () => {
    layOut(15);
    render(<PulliField clickRipple data-testid="field" />);
    fireEvent.click(field(), { clientX: 10, clientY: 10, detail: 1 });
    expect(field()).toHaveAttribute("data-tap", "a");
    const taps = dots().map((dot) => Number(dot.style.getPropertyValue("--k-tap")));
    expect(taps[0]).toBe(0);
    expect(taps[1]).toBe(1);
    expect(taps[3]).toBe(3);
    fireEvent.click(field(), { clientX: 10, clientY: 10, detail: 1 });
    expect(field()).toHaveAttribute("data-tap", "b");
  });

  it("leaves clicks alone without clickRipple and with reduced motion", () => {
    const { unmount } = render(<PulliField data-testid="field" />);
    fireEvent.click(field());
    expect(field()).not.toHaveAttribute("data-tap");
    unmount();
    systemReduces(true);
    render(<PulliField clickRipple data-testid="field" />);
    fireEvent.click(field());
    expect(field()).not.toHaveAttribute("data-tap");
  });

  it("softens the dots behind content marked data-quiet, and only there", () => {
    layOut(15);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const box = this.hasAttribute("data-quiet")
        ? { left: 120, top: 70, width: 60, height: 40 }
        : { left: 0, top: 0, width: 300, height: 180 };
      return DOMRect.fromRect?.({ x: box.left, y: box.top, ...box }) ?? (box as DOMRect);
    });
    const { rerender } = render(
      <PulliField data-testid="field">
        <h2 data-quiet="">Ship faster</h2>
      </PulliField>,
    );
    const quiet = (index: number) =>
      Number(dots()[index]?.style.getPropertyValue("--k-quiet") || 1);
    const middle = 4 * 15 + 7;
    expect(quiet(middle)).toBe(0.2);
    expect(quiet(0)).toBe(1);
    rerender(
      <PulliField quietZone="clear" data-testid="field">
        <h2 data-quiet="">Ship faster</h2>
      </PulliField>,
    );
    expect(quiet(middle)).toBe(0.08);
    rerender(
      <PulliField quietZone="off" data-testid="field">
        <h2 data-quiet="">Ship faster</h2>
      </PulliField>,
    );
    expect(quiet(middle)).toBe(1);
  });
});

const lenses = ["magnify", "pinch"] as const;
/** The look a lens opens with: its own preset over the defaults. */
const home = (lens: (typeof lenses)[number]): PulliFieldLook => ({
  ...pulliLensDefaults,
  ...pulliLensWays,
  dotSize: 3,
  speed: 1,
  clickEffect: true,
  ...(pulliFieldPresets[pulliFieldHomes[lens]] as Partial<PulliFieldLook>),
  lens,
});
const under = (
  look: Partial<PulliFieldLook> = {},
  around: Parameters<typeof shaderAt<PulliFieldLook>>[3] = {},
) =>
  shaderAt<PulliFieldLook>(
    createLens,
    controls,
    { ...home(look.lens as "magnify"), ...look },
    around,
  );
const pointer = { x: 200, y: 100, vx: 0, vy: 0, inside: true, down: false };

describe("US-MOT-72 PulliField under a lens", () => {
  beforeEach(() => void stubCanvas());
  afterEach(() => vi.restoreAllMocks());

  it("keeps its grid without a lens, the default, and draws one decorative canvas with one", async () => {
    const { container, rerender } = render(<PulliField data-testid="field" />);
    expect(dots()).toHaveLength(135);
    expect(field().querySelector("canvas")).toBeNull();
    rerender(
      <PulliField lens="magnify" data-testid="field">
        <h2>Ship faster</h2>
      </PulliField>,
    );
    expect(dots()).toHaveLength(0);
    const layer = field().querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(field()).toHaveAttribute("data-lens", "magnify");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("takes its lens from a preset, and a prop beside it wins", () => {
    const { rerender } = render(<PulliField preset="temple-whirl" data-testid="field" />);
    expect(field()).toHaveAttribute("data-lens", "pinch");
    rerender(<PulliField preset="temple-whirl" lens="magnify" data-testid="field" />);
    expect(field()).toHaveAttribute("data-lens", "magnify");
    rerender(<PulliField preset="temple-whirl" lens="none" data-testid="field" />);
    expect(field()).not.toHaveAttribute("data-lens");
  });

  it("offers at least 2 presets for each lens and 2 without, each whole", () => {
    const all = Object.entries<PulliFieldProps>(pulliFieldPresets);
    for (const lens of ["none", ...lenses] as const) {
      const own = all.filter(([, preset]) => (preset.lens ?? "none") === lens);
      expect(own.length, lens).toBeGreaterThanOrEqual(2);
      const [, first = {}] = own.find(([name]) => name === pulliFieldHomes[lens]) ?? [];
      for (const [name, preset] of own)
        expect(Object.keys(preset), name).toEqual(expect.arrayContaining(Object.keys(first)));
    }
    expect(controls.parse({})).toMatchObject(pulliLensDefaults);
  });

  it("gives the playground only the controls each lens uses", () => {
    expect(controlsByLens.none).toContain("columns");
    expect(controlsByLens.none).not.toContain("lensSize");
    for (const lens of lenses) {
      expect(controlsByLens[lens]).toEqual(
        expect.arrayContaining(["lens", "lensSize", "twist", "holdToZoom", "quietZone"]),
      );
      expect(controlsByLens[lens]).not.toContain("columns");
    }
  });

  it("fills the box with a dot every 14 px, and half as many on a touch screen", () => {
    const here = under({ lens: "magnify" });
    here.painter.prepare?.(here.scene);
    here.play(0.1);
    const cells = (800 / 14) * (400 / 14);
    expect(here.log.points).toBeGreaterThan(cells);
    const touch = under({ lens: "magnify" }, { coarse: true });
    touch.painter.prepare?.(touch.scene);
    touch.play(0.1);
    expect(touch.log.points / here.log.points).toBeCloseTo(0.5, 0);
    expect(touch.log.points).toBeLessThan(here.log.points * 0.6);
  });

  it("spreads the dots with magnify and draws them in with pinch, never past each other", () => {
    expect(under({ lens: "magnify" }).play(2).uBend?.[0]).toBeGreaterThan(0.5);
    const pinch = under({ lens: "pinch", lensStrength: 2 }).play(2).uBend?.[0] ?? 0;
    expect(pinch).toBeLessThan(-0.5);
    expect(pinch).toBeGreaterThan(-1);
    // Neighbours keep their order as long as the way out from the middle only ever grows.
    for (const lensStrength of [0.2, 1, 2]) {
      const [bend = 0, power = 0] = under({ lens: "magnify", lensStrength }).play(2).uBend ?? [];
      let last = 0;
      for (let r = 0.01; r < 4; r += 0.01) {
        const now = r * (1 + bend * Math.exp(-(r ** power)));
        expect(now, `${lensStrength} at ${r}`).toBeGreaterThan(last);
        last = now;
      }
    }
  });

  it("glides after the pointer, and wanders by itself when it leaves", () => {
    const here = under({ lens: "magnify" }, { pointer });
    const at = (seconds: number) => here.play(seconds).uLens?.slice(0, 2) ?? [];
    at(0.1);
    const [x = 0, y = 0] = at(4);
    expect(x).toBeCloseTo(200, -1);
    expect(y).toBeCloseTo(100, -1);
    here.scene.pointer = { ...pointer, inside: false };
    const away = at(6);
    expect(Math.hypot((away[0] ?? 0) - 200, (away[1] ?? 0) - 100)).toBeGreaterThan(60);
    expect(at(2)).not.toEqual(away);
  });

  it("holds one still frame with reduced motion, whole", () => {
    const { play } = under({ lens: "magnify" }, { still: true, pointer });
    const first = structuredClone(play(0.02));
    expect(first.uLens?.[3]).toBe(1);
    expect(play(3)).toEqual(first);
  });

  it("shows a still version without WebGL2, different for each lens, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    for (const lens of lenses) {
      const { unmount } = render(<PulliField lens={lens} data-testid="field" />);
      act(() => observeScreen.show(field()));
      await waitFor(() => expect(field().querySelector("[data-fallback]")).not.toBeNull());
      expect(field().querySelector("canvas")).toBeNull();
      unmount();
    }
    const still = lenses.map((lens) => JSON.stringify(pulliLensStill(home(lens))));
    expect(new Set(still).size).toBe(2);
    expect(error).not.toHaveBeenCalled();
  });

  it("stops when paused, with a lens and without", () => {
    for (const lens of ["none", "magnify"] as const) {
      const { rerender, unmount } = render(<PulliField lens={lens} data-testid="field" />);
      act(() => observeScreen.show(field()));
      expect(field()).not.toHaveAttribute("data-paused");
      rerender(<PulliField lens={lens} paused data-testid="field" />);
      expect(field()).toHaveAttribute("data-paused");
      unmount();
    }
  });
});
