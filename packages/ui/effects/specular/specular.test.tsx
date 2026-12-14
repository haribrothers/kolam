import { readFileSync } from "node:fs";
import path from "node:path";
import { MotionConfig } from "@kolamui/motion";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Card, CardHeader, CardTitle } from "../../src/card";
import { ThemeProvider } from "../../src/theme-provider";
import { specular } from "./specular";

// Read from the package root, where the tests run.
const css = readFileSync(path.resolve("effects/specular/specular.css"), "utf8");
const item = JSON.parse(readFileSync(path.resolve("effects/specular/item.json"), "utf8"));

/** The Glass look as a project writes it, cut down to the token the effect reads. */
const lookCss = `
  [data-look="glass"] { --glass-refraction: 48; }
  [data-theme="high-contrast"] [data-look="glass"],
  [data-transparency="reduce"] [data-look="glass"] { --glass-refraction: initial; }
`;

let systemReduces = false;
let stop: () => void = () => {};

beforeEach(() => {
  systemReduces = false;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: systemReduces && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  const style = document.createElement("style");
  style.dataset.test = "look";
  style.textContent = lookCss;
  document.head.append(style);
});

afterEach(() => {
  stop();
  stop = () => {};
  document.head.querySelector('[data-test="look"]')?.remove();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-transparency");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** An element at 100, 50 on the page, 200 × 100 px, as the browser would lay it out. */
function placed<T extends HTMLElement>(element: T, left = 100, top = 50): T {
  element.getBoundingClientRect = () => new DOMRect(left, top, 200, 100);
  return element;
}

function move(x: number, y: number, pointerType = "mouse") {
  document.dispatchEvent(
    new PointerEvent("pointermove", { bubbles: true, clientX: x, clientY: y, pointerType }),
  );
  vi.advanceTimersToNextFrame();
}

const light = (element: HTMLElement) => [
  element.style.getPropertyValue("--specular-x"),
  element.style.getPropertyValue("--specular-y"),
];

function glassSurfaces() {
  render(
    <div data-look="glass">
      <header data-chrome="" data-testid="chrome">
        Acme
      </header>
      <div data-slot="dialog-content" data-testid="dialog" />
      <div data-slot="select-popup" data-testid="popup" />
      <div data-float="" data-testid="float" />
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Team plan</CardTitle>
        </CardHeader>
      </Card>
    </div>,
  );
  return ["chrome", "dialog", "popup", "float", "card"].map((id) => placed(screen.getByTestId(id)));
}

describe("US-MOT-18 specular", () => {
  it("is an effect named specular that holds still with reduced motion and needs no engine", () => {
    expect(specular).toMatchObject({
      id: "specular",
      name: "Specular",
      description: "A soft light follows the pointer on glass.",
      reducedMotion: "still",
    });
    expect(specular.engines).toBeUndefined();
    expect(item).toMatchObject({
      name: "specular",
      kind: "effect",
      targets: ["dialog-content", "select-popup", "card"],
    });
    expect(item.engines).toBeUndefined();
  });

  it("draws a soft white light at --specular-intensity (20%), resting at the top-left edge until the pointer moves", () => {
    expect(css).toMatch(
      /\[data-specular\] \{\s+background-image: radial-gradient\(\s+var\(--specular-size, 180px\) circle at var\(--specular-x, 0px\) var\(--specular-y, 0px\),\s+color-mix\(in srgb, white var\(--specular-intensity, 20%\), transparent\),\s+transparent 70%\s+\);/,
    );
  });

  it("lights glass layers and cards, and nothing else", () => {
    const surfaces = glassSurfaces();
    render(
      <div data-look="glass">
        <p data-testid="text">Plain text</p>
      </div>,
    );
    stop = specular.install();
    for (const surface of surfaces) expect(surface).toHaveAttribute("data-specular", "");
    expect(screen.getByTestId("text")).not.toHaveAttribute("data-specular");
  });

  it("follows the pointer over a glass layer, once a frame", () => {
    const [chrome, dialog] = glassSurfaces() as [HTMLElement, HTMLElement];
    stop = specular.install();
    expect(light(dialog)).toEqual(["", ""]);
    document.dispatchEvent(
      new PointerEvent("pointermove", { clientX: 150, clientY: 70, pointerType: "mouse" }),
    );
    document.dispatchEvent(
      new PointerEvent("pointermove", { clientX: 160, clientY: 80, pointerType: "mouse" }),
    );
    // Nothing moves until the frame, and then only to the last position.
    expect(light(dialog)).toEqual(["", ""]);
    vi.advanceTimersToNextFrame();
    expect(light(dialog)).toEqual(["60px", "30px"]);
    expect(light(chrome)).toEqual(["60px", "30px"]);
  });

  it("leaves surfaces the light can't reach as they were", () => {
    render(
      <div data-look="glass">
        <div data-float="" data-testid="near" />
        <div data-float="" data-testid="far" />
      </div>,
    );
    const near = placed(screen.getByTestId("near"), 100, 50);
    const far = placed(screen.getByTestId("far"), 900, 600);
    stop = specular.install();
    move(150, 70);
    expect(light(near)).toEqual(["50px", "20px"]);
    expect(light(far)).toEqual(["", ""]);
  });

  it("doesn't move for a touch", () => {
    const [, dialog] = glassSurfaces() as [HTMLElement, HTMLElement];
    stop = specular.install();
    move(150, 70, "touch");
    expect(light(dialog)).toEqual(["", ""]);
  });

  it("stays still at the top-left edge when the system reduces motion", () => {
    systemReduces = true;
    const [, dialog] = glassSurfaces() as [HTMLElement, HTMLElement];
    stop = specular.install();
    move(150, 70);
    expect(dialog).toHaveAttribute("data-specular", "");
    expect(light(dialog)).toEqual(["", ""]);
  });

  it("follows MotionConfig: always holds the light still, never follows whatever the system says", () => {
    systemReduces = true;
    render(
      <div data-look="glass">
        <MotionConfig reducedMotion="always">
          <div data-float="" data-testid="reduced" />
        </MotionConfig>
        <MotionConfig reducedMotion="never">
          <div data-float="" data-testid="kiosk" />
        </MotionConfig>
      </div>,
    );
    const reduced = placed(screen.getByTestId("reduced"));
    const kiosk = placed(screen.getByTestId("kiosk"));
    stop = specular.install();
    move(150, 70);
    expect(light(reduced)).toEqual(["", ""]);
    expect(light(kiosk)).toEqual(["50px", "20px"]);
  });

  it("puts the light back at the edge when reduced motion is turned on", async () => {
    const view = render(
      <div data-look="glass">
        <MotionConfig reducedMotion="user">
          <div data-float="" data-testid="float" />
        </MotionConfig>
      </div>,
    );
    const float = placed(screen.getByTestId("float"));
    stop = specular.install();
    move(150, 70);
    expect(light(float)).toEqual(["50px", "20px"]);
    view.rerender(
      <div data-look="glass">
        <MotionConfig reducedMotion="always">
          <div data-float="" data-testid="float" />
        </MotionConfig>
      </div>,
    );
    await vi.advanceTimersByTimeAsync(0);
    const same = placed(screen.getByTestId("float"));
    expect(light(same)).toEqual(["", ""]);
    move(180, 90);
    expect(light(same)).toEqual(["", ""]);
  });

  it("draws nothing in a look other than glass", () => {
    render(
      <div data-look="material">
        <div data-chrome="" data-testid="chrome" />
        <Card data-testid="card">Team plan</Card>
      </div>,
    );
    const chrome = placed(screen.getByTestId("chrome"));
    stop = specular.install();
    move(150, 70);
    expect(chrome).not.toHaveAttribute("data-specular");
    expect(screen.getByTestId("card")).not.toHaveAttribute("data-specular");
    expect(light(chrome)).toEqual(["", ""]);
  });

  it.each([
    ["high contrast", "data-theme", "high-contrast"],
    ["reduced transparency", "data-transparency", "reduce"],
  ])(
    "draws nothing in %s, and lights glass again when it is turned off",
    async (_, name, value) => {
      const surfaces = glassSurfaces();
      stop = specular.install();
      move(150, 70);
      document.documentElement.setAttribute(name, value);
      await vi.advanceTimersByTimeAsync(0);
      for (const surface of surfaces) {
        expect(surface).not.toHaveAttribute("data-specular");
        expect(light(surface)).toEqual(["", ""]);
      }
      document.documentElement.removeAttribute(name);
      await vi.advanceTimersByTimeAsync(0);
      for (const surface of surfaces) expect(surface).toHaveAttribute("data-specular", "");
    },
  );

  it("turns the light off in CSS too where glass is solid", () => {
    expect(css).toContain(
      "@media (prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active) {\n  [data-specular] {\n    background-image: none;",
    );
    expect(css).toContain(
      ':is([data-theme="high-contrast"], [data-transparency="reduce"]) [data-specular] {\n  background-image: none;',
    );
  });

  it("lights a layer that opens later, such as a popup", async () => {
    stop = specular.install();
    const view = render(<div data-look="glass" />);
    const popup = document.createElement("div");
    popup.setAttribute("data-slot", "select-popup");
    view.container.querySelector("[data-look]")?.append(popup);
    await vi.advanceTimersByTimeAsync(0);
    expect(popup).toHaveAttribute("data-specular", "");
  });

  it("keeps the light out of names, focus and clicks: it is a background, not an element", () => {
    const [, dialog] = glassSurfaces() as [HTMLElement, HTMLElement];
    const before = dialog.innerHTML;
    stop = specular.install();
    move(150, 70);
    expect(dialog.innerHTML).toBe(before);
  });

  it("runs through ThemeProvider, and clean-up removes the light and its listener", () => {
    const view = render(
      <ThemeProvider effects={[specular]}>
        <div data-look="glass">
          <div data-float="" data-testid="float" />
        </div>
      </ThemeProvider>,
    );
    const float = placed(screen.getByTestId("float"));
    expect(float).toHaveAttribute("data-specular", "");
    move(150, 70);
    expect(light(float)).toEqual(["50px", "20px"]);
    view.rerender(
      <ThemeProvider effects={[]}>
        <div data-look="glass">
          <div data-float="" data-testid="float" />
        </div>
      </ThemeProvider>,
    );
    expect(float).not.toHaveAttribute("data-specular");
    expect(light(float)).toEqual(["", ""]);
    move(160, 80);
    expect(light(float)).toEqual(["", ""]);
  });
});
