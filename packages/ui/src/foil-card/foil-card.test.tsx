import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { FoilCard, type FoilCardProps } from ".";
import { createGlitter } from "./foil-card.engine";
import { createMirror } from "./foil-card-mirror.engine";
import { foilCardPresets } from "./presets";

beforeEach(() => {
  stubCanvas();
});
afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

const show = (props: Partial<FoilCardProps> = {}) =>
  render(
    <FoilCard
      name="Anjali Rao"
      role="Design engineer"
      idleShimmer={false}
      intro={false}
      action={<a href="#contact">Contact Anjali</a>}
      {...props}
    />,
  );
const root = () => document.querySelector("[data-slot=foil-card]") as HTMLElement;
const plane = () => screen.getByRole("group", { name: "Anjali Rao" });
/** How far it leans now, in degrees. */
const lean = () => Number(/([\d.]+)deg/.exec(plane().style.transform)?.[1] ?? 0);
function point(x: number, y: number, pointerType = "mouse") {
  root().getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 450 }) as DOMRect;
  fireEvent.pointerMove(root(), { clientX: 320 * x, clientY: 450 * y, pointerType });
}
const wait = (ms = 120) => act(() => new Promise((done) => setTimeout(done, ms)));
const light = { x: 0, y: 0, lx: 0.5, ly: 0.5, on: 1 };

describe("US-MOT-29 FoilCard", () => {
  it("tilts up to 12° and moves its foil and glints with the pointer", async () => {
    show();
    point(1, 0.5);
    await waitFor(() => expect(lean()).toBeGreaterThan(11.9));
    expect(lean()).toBeLessThanOrEqual(12);
    expect(Number(root().style.getPropertyValue("--foil-lx"))).toBeCloseTo(1, 1);
    expect(Number(root().style.getPropertyValue("--foil-tx"))).toBeCloseTo(1, 1);
    fireEvent.pointerLeave(root());
    await waitFor(() => expect(lean()).toBe(0));
  });

  it.each(Object.entries(foilCardPresets).slice(1))(
    "the %s preset changes the card's layout, pattern, palette or finish",
    (preset) => {
      const { container, unmount } = show();
      const plain = container.innerHTML;
      unmount();
      const picked = show({ preset: preset as FoilCardProps["preset"] });
      expect(picked.container.innerHTML).not.toBe(plain);
      const { layout = "profile", finish = "foil" } = foilCardPresets[
        preset as keyof typeof foilCardPresets
      ] as Partial<FoilCardProps>;
      expect(root()).toHaveAttribute("data-layout", layout);
      expect(root()).toHaveAttribute("data-finish", finish);
    },
  );

  it("settles at 4° with keyboard focus, its ring on the part that tilts, and its link in reach", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    expect(plane()).toHaveFocus();
    await waitFor(() => expect(lean()).toBeCloseTo(4, 1));
    await user.tab();
    await user.tab();
    expect(plane()).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("link", { name: "Contact Anjali" })).toBeVisible();
    expect(lean()).toBeCloseTo(4, 1);
  });

  it("rests with still foil on a touch screen, and never asks for the device's motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const listen = vi.spyOn(window, "addEventListener");
    show({ idleShimmer: true, intro: true });
    act(() => observeScreen.show(root()));
    point(1, 0.5, "touch");
    await wait();
    expect(plane().style.transform).toBe("");
    expect(listen.mock.calls.filter(([type]) => /device/.test(type))).toEqual([]);
  });

  it("holds still under reduced motion", async () => {
    systemReduces(true);
    show({ idleShimmer: true, intro: true });
    act(() => observeScreen.show(root()));
    const light = root().style.cssText;
    point(1, 0.5);
    await wait();
    expect(plane().style.transform).toBe("");
    expect(root().style.cssText).toBe(light);
  });

  it("takes foil and glare off in high contrast and with reduced transparency", () => {
    const { container } = show();
    const lit = [...container.querySelectorAll<HTMLElement>("[data-face=front] [class]")].filter(
      (one) => /repeating|conic|radial/.test(one.style.backgroundImage),
    );
    expect(lit.length).toBeGreaterThan(0);
    for (const one of lit) {
      const off = one.closest('[class*="data-theme=high-contrast"]');
      expect(off?.className).toContain("prefers-reduced-transparency:reduce");
    }
  });

  it("turns over with its button or Enter", async () => {
    const user = userEvent.setup();
    const onTurn = vi.fn();
    show({ onTurn });
    await user.click(screen.getAllByRole("button", { name: "Turn over" })[0] as HTMLElement);
    expect(onTurn).toHaveBeenLastCalledWith(true);
    expect(root().querySelector("[data-face=front]")).toHaveAttribute("inert");
    plane().focus();
    await user.keyboard("{Enter}");
    expect(onTurn).toHaveBeenLastCalledWith(false);
  });

  it("never lets a speck of glitter change more than 3 times a second", () => {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, { clientWidth: { value: 60 }, clientHeight: { value: 60 } });
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    /** How bright each speck is in the frame being drawn, by its place. */
    let seen = new Map<string, number>();
    let speck = "";
    Object.assign(pen, {
      quadraticCurveTo: (x: number, y: number) => {
        speck = `${x} ${y}`;
      },
      fill: () => seen.set(speck, pen.globalAlpha),
    });
    const glitter = createGlitter(canvas);
    const lit = new Map<string, { on: boolean; changes: number }>();
    // The light jumps from corner to corner every other frame, far faster than any hand.
    for (let frame = 0; frame < 60; frame++) {
      seen = new Map();
      const side = Math.floor(frame / 2) % 2;
      glitter?.draw({ ...light, lx: side, ly: side }, 1000 + frame * 16.7);
      for (const place of new Set([...lit.keys(), ...seen.keys()])) {
        const on = (seen.get(place) ?? 0) > 0.5;
        const was = lit.get(place) ?? { on: false, changes: 0 };
        lit.set(place, { on, changes: was.changes + (on === was.on ? 0 : 1) });
      }
    }
    const changes = [...lit.values()].map((one) => one.changes);
    expect(Math.max(...changes)).toBeGreaterThan(0);
    expect(Math.max(...changes)).toBeLessThanOrEqual(3);
  });

  it("holds a reflected video on its first frame under reduced motion", async () => {
    const play = vi.fn(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      this.dispatchEvent(new Event("loadeddata"));
    });
    const film = { video: "/lake.mp4" };
    await createMirror(document.createElement("canvas"), film, false, () => {});
    expect(play).not.toHaveBeenCalled();
    await createMirror(document.createElement("canvas"), film, true, () => {});
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("reflects a drawn room without a picture of the Dev's own, and no camera", async () => {
    const calls = stubCanvas();
    const mirror = await createMirror(document.createElement("canvas"), undefined, true, () => {});
    expect(mirror?.draw({ ...light, x: 0.4 })).toBe(false);
    expect(calls.fillRect).toBeGreaterThan(4);
    expect(calls.drawImage).toBeGreaterThan(10);
    expect(createMirror.toString()).not.toContain("getUserMedia");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
