import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { ZoomLens, type ZoomLensProps } from ".";
import { lensShift } from "./zoom-lens.engine";

/** jsdom has no layout: the picture is 400 px by 300 px, from the page's top left. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  observeScreen.reset();
});

const photo = { src: "/tram.webp", alt: "A yellow tram" };
const show = (props: Partial<ZoomLensProps> = photo) => {
  render(<ZoomLens {...props} />);
  act(() => observeScreen.show(root()));
};
const root = () => screen.getByRole("group", { name: "Magnifier" });
const lens = () => root().querySelector("[data-lens]") as HTMLElement;
const shown = () => lens().querySelector("[data-shown]") !== null;
const numbers = (transform: string) => transform.match(/-?[\d.]+/g)?.map(Number) ?? [];
/** The middle of the lens on the picture. */
const middle = () => {
  const [x = 0, y = 0] = numbers(lens().style.transform);
  const half = Number.parseFloat(lens().style.getPropertyValue("--lens-size")) / 2;
  return [x + half, y + half];
};
/** The point of the picture in the middle of the lens, and how many times larger it is. */
const seen = () => {
  const copy = lens().querySelector("[data-copy]") as HTMLElement;
  const [x = 0, y = 0, by = 1] = numbers(copy.style.transform);
  const reach = Number.parseFloat((copy.parentElement as HTMLElement).style.inset || "0");
  const half = Number.parseFloat(lens().style.getPropertyValue("--lens-size")) / 2 - reach;
  return { x: (half - x) / by, y: (half - y) / by, by };
};
const point = (x: number, y: number, more: object = {}) =>
  fireEvent.pointerMove(root(), { clientX: x, clientY: y, pointerType: "mouse", ...more });
const finger = (type: "pointerDown" | "pointerMove" | "pointerUp", x: number, y: number) =>
  fireEvent[type](root(), { clientX: x, clientY: y, pointerType: "touch" });

describe("US-MOT-38 ZoomLens", () => {
  it("shows the part of the image under the pointer at twice its size in a 160 px circle", async () => {
    show();
    expect(shown()).toBe(false);
    point(120, 90);
    expect(shown()).toBe(true);
    expect(lens().style.getPropertyValue("--lens-size")).toBe("160px");
    await waitFor(() => expect(middle()).toEqual([120, 90]));
    expect(seen()).toEqual({ x: 120, y: 90, by: 2 });
    fireEvent.pointerLeave(root(), { pointerType: "mouse" });
    expect(shown()).toBe(false);
  });

  it("follows with a soft lag, and at once under reduced motion", async () => {
    show();
    point(100, 100);
    point(300, 100);
    expect(middle()).toEqual([100, 100]);
    await waitFor(() => expect(middle()[0]).toBeGreaterThan(100));
    expect(middle()[0]).toBeLessThan(300);
    await waitFor(() => expect(middle()).toEqual([300, 100]), { timeout: 3000 });
  });

  it("appears without easing and never lags under reduced motion", () => {
    systemReduces(true);
    show();
    point(100, 100);
    point(300, 100);
    expect(root()).toHaveAttribute("data-still");
    expect(middle()).toEqual([300, 100]);
    expect(lens().innerHTML).toContain("[[data-still]_&amp;]:transition-none");
  });

  it("keeps its middle flat and bends more and more toward the rim", () => {
    for (const glass of [false, true]) {
      const look = { radius: 80, zoom: 2, bend: 0.8, hole: 0, glass };
      expect(lensShift(look, 10)).toBe(0);
      expect(lensShift(look, 30)).toBe(0);
      expect(lensShift(look, 60)).toBeGreaterThan(0);
      expect(lensShift(look, 78)).toBeGreaterThan(lensShift(look, 60));
      expect(lensShift({ ...look, bend: 0 }, 78)).toBe(0);
    }
    // Through the ring's open middle nothing is bent at all.
    const ring = { radius: 80, zoom: 2, bend: 0.8, hole: 0.6, glass: true };
    expect(lensShift(ring, 40)).toBe(0);
    expect(lensShift(ring, 76)).not.toBe(0);
  });

  it("lays glass over the content, where it rests until the pointer comes and goes back after", async () => {
    show({ style: "glass", rest: [0.25, 0.5], children: <p>Thrown by hand</p> });
    expect(shown()).toBe(true);
    expect(middle()).toEqual([100, 150]);
    // The words are there once for everyone; the lens has a copy no one else meets.
    expect(root().querySelectorAll("p")).toHaveLength(2);
    expect(lens()).toHaveAttribute("aria-hidden", "true");
    expect(lens()).toHaveAttribute("inert");
    expect(lens()).toHaveClass("pointer-events-none");
    expect(lens().querySelector("[data-shadow]")).toHaveStyle({ opacity: "0.5" });
    point(300, 60);
    await waitFor(() => expect(middle()).toEqual([300, 60]), { timeout: 3000 });
    // While text is being selected the glass keeps still.
    point(20, 20, { buttons: 1 });
    await act(() => new Promise((done) => setTimeout(done, 60)));
    expect(middle()).toEqual([300, 60]);
    fireEvent.pointerLeave(root(), { pointerType: "mouse" });
    await waitFor(() => expect(middle()).toEqual([100, 150]), { timeout: 3000 });
    expect(shown()).toBe(true);
  });

  it("bends its rim with a filter, except in Safari, which would show an empty lens", async () => {
    const canvas = HTMLCanvasElement.prototype;
    vi.spyOn(canvas, "toDataURL").mockReturnValue("data:image/png;base64,");
    vi.spyOn(canvas, "getContext").mockReturnValue({
      createImageData: (width: number, height: number) => ({
        data: new Uint8ClampedArray(width * height * 4),
      }),
      putImageData: () => undefined,
    } as unknown as CanvasRenderingContext2D & ImageBitmapRenderingContext);
    const vendor = vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
    const glass = { style: "glass", children: <p>Thrown by hand</p> } as const;
    const { unmount } = render(<ZoomLens {...glass} />);
    act(() => observeScreen.show(root()));
    await waitFor(() => expect(lens().querySelector("filter")).not.toBeNull());
    unmount();
    vendor.mockReturnValue("Apple Computer, Inc.");
    show(glass);
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(lens().querySelector("filter")).toBeNull();
    expect(seen().by).toBe(2);
  });

  it("shows on press and hold, above the finger, and leaves a swipe to the page", async () => {
    vi.useFakeTimers();
    show();
    finger("pointerDown", 200, 200);
    finger("pointerMove", 200, 170);
    act(() => void vi.advanceTimersByTime(600));
    expect(shown()).toBe(false);
    const swipe = new Event("touchmove", { cancelable: true, bubbles: true });
    root().dispatchEvent(swipe);
    expect(swipe.defaultPrevented).toBe(false);
    finger("pointerUp", 200, 170);

    finger("pointerDown", 200, 200);
    act(() => void vi.advanceTimersByTime(600));
    expect(shown()).toBe(true);
    expect(seen()).toMatchObject({ x: 200, y: 200 });
    expect(middle()[1]).toBeLessThan(200 - 80);
    const drag = new Event("touchmove", { cancelable: true, bubbles: true });
    root().dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
    finger("pointerUp", 200, 200);
    expect(shown()).toBe(false);
  });

  it("shows and moves with the arrow keys, and Escape puts it away", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    expect(root()).toHaveFocus();
    expect(root()).toHaveAccessibleDescription("Arrow keys move the lens, Escape puts it away");
    await user.keyboard("{ArrowRight}");
    expect(shown()).toBe(true);
    expect(seen()).toMatchObject({ x: 200, y: 150 });
    await user.keyboard("{ArrowRight}{ArrowDown}{Shift>}{ArrowUp}{/Shift}");
    await waitFor(() => expect(middle()).toEqual([232, 174]), { timeout: 3000 });
    await user.keyboard("{Escape}");
    expect(shown()).toBe(false);
  });

  it("keeps the image's own alt text and hides the lens's copy", async () => {
    show({ ...photo, zoomSrc: "/tram-large.webp" });
    expect(screen.getByRole("img", { name: "A yellow tram" })).toHaveAttribute("src", "/tram.webp");
    // The larger file is only fetched once the lens is asked for.
    expect(lens().querySelector("img")).toBeNull();
    point(50, 50);
    expect(lens().querySelector("img")).toHaveAttribute("src", "/tram-large.webp");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect((await axe(root())).violations).toEqual([]);
  });
});
