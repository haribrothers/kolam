import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeCanvas, handFrames } from "../../test/fake-pen";
import { PulliTrail, type PulliTrailProps } from ".";

let frames: ReturnType<typeof handFrames>;
let calls: ReturnType<typeof fakeCanvas>;

/** jsdom has no layout: the section is 600 px by 400 px. */
beforeEach(() => {
  systemReduces(false);
  frames = handFrames();
  calls = fakeCanvas();
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(400);
  // Pictures load at once.
  Object.defineProperties(HTMLImageElement.prototype, {
    decode: { configurable: true, value: () => Promise.resolve() },
    naturalWidth: { configurable: true, get: () => 800 },
    naturalHeight: { configurable: true, get: () => 600 },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
  for (const name of ["decode", "naturalWidth", "naturalHeight"])
    Reflect.deleteProperty(HTMLImageElement.prototype, name);
});

const layer = () => document.querySelector("[data-slot=pulli-trail]") as HTMLElement;
const section = () => screen.getByRole("region", { name: "Rooms" });
const show = async (props: PulliTrailProps = {}) => {
  const page = (more: PulliTrailProps) => (
    <section aria-label="Rooms" style={{ position: "relative" }}>
      <button type="button">Book a room</button>
      <PulliTrail {...props} {...more} />
    </section>
  );
  const { rerender, unmount } = render(page({}));
  act(() => observeScreen.show(layer()));
  // The drawing is fetched when the section is first seen, and reads its colours as it starts.
  await waitFor(() => expect(ready()).toBe(true));
  calls.length = 0;
  return { set: (more: PulliTrailProps) => rerender(page(more)), unmount };
};
/** A trail that listens asks for a frame on the first move. */
const ready = () => {
  fireEvent.pointerMove(section(), { clientX: 60, clientY: 60 });
  return frames.waiting() > 0;
};
/** Moves the pointer across the section, a frame to each step. */
const across = (steps = 24) => {
  for (let i = 1; i <= steps; i++) {
    fireEvent.pointerMove(section(), { clientX: 60 + i * 14, clientY: 60 + i * 6 });
    frames.run(0.016);
  }
};
const drew = (...names: string[]) => calls.filter(({ name }) => names.includes(name)).length;

const withoutGraphicsCard = [
  "pulli",
  "thread",
  "glow",
  "swarm",
  "pixel",
  "image",
  "ribbon",
  "text",
] as const;
const paint = ["arc", "fill", "stroke", "drawImage", "fillText", "fillRect"];

describe("US-MOT-52 PulliTrail", () => {
  it("lies over its section unseen by a screen reader, and takes no clicks", async () => {
    await show();
    expect(layer()).toHaveAttribute("aria-hidden", "true");
    expect(layer()).toHaveClass("pointer-events-none", "absolute", "inset-0");
    expect(screen.getByRole("button", { name: "Book a room" })).toBeEnabled();
    expect((await axe(section())).violations).toEqual([]);
  });

  it("drops pulli dots that join into a line, which is gone 600 ms after the pointer rests", async () => {
    await show();
    across();
    expect(drew("arc")).toBeGreaterThan(20);
    expect(drew("bezierCurveTo")).toBeGreaterThan(20);
    // The hang behind the pointer catches up first; the last dot then lives 600 ms.
    frames.run(1);
    expect(frames.waiting()).toBe(0);
    calls.length = 0;
    frames.run(1);
    expect(calls).toEqual([]);
  });

  it.each(withoutGraphicsCard)(
    "draws %s along the way, finishes when the pointer rests and asks for no more frames",
    async (style) => {
      await show({ style, images: ["/leopard.webp"] });
      await act(async () => {});
      across();
      expect(drew(...paint)).toBeGreaterThan(10);
      frames.run(6);
      expect(frames.waiting()).toBe(0);
      // It starts again when the pointer moves.
      calls.length = 0;
      across();
      expect(drew(...paint)).toBeGreaterThan(10);
    },
  );

  it("keeps the hairlines and their coordinates at rest, with no frames, until the pointer leaves", async () => {
    await show({ style: "cross" });
    across();
    frames.run(3);
    expect(frames.waiting()).toBe(0);
    expect(calls.filter(({ name }) => name === "fillText").at(-1)?.args[0]).toBe("396, 204");
    fireEvent.pointerLeave(section());
    frames.run(3);
    expect(frames.waiting()).toBe(0);
    // The last thing done to the canvas was to clear it.
    const last = calls.map(({ name }) => name).lastIndexOf("clearRect");
    expect(calls.slice(last).filter(({ name }) => paint.includes(name))).toEqual([]);
  });

  it.each(["smoke", "blob"] as const)(
    "pours light instead of %s where there is no WebGL2",
    async (style) => {
      render(
        <section aria-label="Rooms">
          <PulliTrail style={style} />
        </section>,
      );
      act(() => observeScreen.show(layer()));
      await waitFor(() => expect(layer()).toHaveAttribute("data-fallback"));
      await waitFor(() => expect(ready()).toBe(true));
      across();
      expect(drew("drawImage")).toBeGreaterThan(10);
    },
  );

  it("throws out a ring of dots on a click only when asked to", async () => {
    const { set } = await show({ style: "thread" });
    const click = () => {
      calls.length = 0;
      fireEvent.pointerDown(section(), { clientX: 200, clientY: 200 });
      frames.run(0.1);
      return drew("arc");
    };
    expect(click()).toBe(0);
    set({ clickBurst: true });
    expect(click()).toBeGreaterThanOrEqual(12);
  });

  it("stops when the pointer leaves, off screen and in a hidden tab", async () => {
    await show();
    across();
    fireEvent.pointerLeave(section());
    frames.run(2);
    expect(frames.waiting()).toBe(0);
    across(4);
    act(() => observeScreen.hide(layer()));
    expect(frames.waiting()).toBe(0);
    across(4);
    expect(frames.waiting()).toBe(0);
    act(() => observeScreen.show(layer()));
    across(4);
    expect(frames.waiting()).toBe(1);
    act(() => observeScreen.hideTab());
    expect(frames.waiting()).toBe(0);
    act(() => observeScreen.showTab());
  });

  it("does not follow a finger", async () => {
    await show();
    frames.run(2);
    calls.length = 0;
    fireEvent.pointerMove(section(), { clientX: 300, clientY: 200, pointerType: "touch" });
    expect(frames.waiting()).toBe(0);
  });

  it("draws nothing with a coarse pointer", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<PulliTrail />);
    act(() => observeScreen.show(layer()));
    expect(layer()).toBeEmptyDOMElement();
  });

  it("draws nothing with reduced motion", () => {
    systemReduces(true);
    render(<PulliTrail />);
    act(() => observeScreen.show(layer()));
    expect(layer()).toBeEmptyDOMElement();
    expect(layer()).toHaveAttribute("data-still");
  });

  it("stamps the letters of its text in turn, or lets them follow in a chain", async () => {
    const { set } = await show({ style: "text", text: "ab", length: 2 });
    across();
    const written = () =>
      calls.filter(({ name }) => name === "fillText").map(({ args }) => args[0] as string);
    expect(written().slice(-2).sort()).toEqual(["a", "b"]);
    const stamped = written().length;
    set({ style: "text", text: "ab", length: 2, textMode: "follow" });
    calls.length = 0;
    across();
    expect(written().length).toBeLessThan(stamped);
    expect(new Set(written())).toEqual(new Set(["a", "b"]));
  });

  it("lets go of its section when it is taken away", async () => {
    const { unmount } = await show();
    across(4);
    unmount();
    expect(frames.waiting()).toBe(0);
  });
});
