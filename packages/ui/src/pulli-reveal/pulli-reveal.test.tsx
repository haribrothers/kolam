import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeCanvas, handFrames } from "../../test/fake-pen";
import { PulliReveal, type PulliRevealProps } from ".";
import { makeField, type RevealScene } from "./pulli-reveal.engine";
import { pulliRevealDefaults } from "./styles";

const photo = { src: "/leopard.webp", alt: "A snow leopard" };
let frames: ReturnType<typeof handFrames>;
let calls: ReturnType<typeof fakeCanvas>;

/** jsdom has no layout or images: the box is 400 px by 300 px, and every image has loaded. */
beforeEach(() => {
  systemReduces(false);
  frames = handFrames();
  calls = fakeCanvas();
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(600);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

const root = () => screen.getByRole("group", { name: "Image reveal" });
const show = (props: Partial<PulliRevealProps> = {}) => {
  const page = render(<PulliReveal {...photo} {...props} />);
  act(() => observeScreen.show(root()));
  return page;
};
const drawn = async (props: Partial<PulliRevealProps> = {}) => {
  const page = show(props);
  await waitFor(() => expect(root()).toHaveAttribute("data-drawn"));
  // A turn of the event loop, so the effects of that render have run and it listens for scrolling.
  await act(() => new Promise<void>((done) => setTimeout(done)));
  act(() => void frames.run(1));
  return page;
};
const coarse = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(pointer: coarse)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));

/** A scene with the pointer in the middle of a 400 px by 300 px box. */
const scene = (more: Partial<RevealScene> = {}): RevealScene =>
  ({
    look: pulliRevealDefaults,
    width: 400,
    height: 300,
    pointer: { x: 200, y: 150, inside: true },
    whole: 0,
    origin: { x: 0, y: 0 },
    ...more,
  }) as RevealScene;

describe("US-MOT-52 PulliReveal", () => {
  it("keeps the image with its alt text, and prints it in theme colours over it", async () => {
    const { container } = await drawn();
    expect(screen.getByRole("img", { name: "A snow leopard" })).toHaveAttribute(
      "src",
      "/leopard.webp",
    );
    const canvas = container.querySelector("canvas") as HTMLElement;
    expect(canvas.closest("[aria-hidden=true]")).not.toBeNull();
    expect(calls.filter((call) => call.name === "arc").length).toBeGreaterThan(500);
    expect((await axe(root())).violations).toEqual([]);
  });

  it("shows the image in a soft circle round the pointer, and lets it go back over linger", () => {
    const place = (...at: number[]) => Float32Array.from(at);
    // The middle, inside the soft rim, and past the radius of 120 px.
    const field = makeField(place(200, 290, 330), place(150, 150, 150));
    for (let i = 0; i < 60; i++) field.advance(scene(), 1 / 60);
    const [middle = 0, rim = 0, outside = 0] = field.shown;
    expect(middle).toBeCloseTo(1, 2);
    expect(rim).toBeGreaterThan(0.1);
    expect(rim).toBeLessThan(0.9);
    expect(outside).toBe(0);
    // It rests while the pointer does.
    expect(field.advance(scene(), 1 / 60).moving).toBe(false);
    const away = scene({ pointer: { x: 200, y: 150, inside: false } });
    for (let i = 0; i < 36; i++) field.advance(away, 1 / 60);
    expect(field.shown[0]).toBeCloseTo(0.5, 1);
    for (let i = 0; i < 40; i++) field.advance(away, 1 / 60);
    expect(field.shown[0]).toBe(0);
  });

  it("draws while the pointer moves something, and no frame once it rests", async () => {
    await drawn();
    expect(frames.waiting()).toBe(0);
    fireEvent.pointerMove(root(), { clientX: 200, clientY: 150, pointerType: "mouse" });
    expect(frames.waiting()).toBe(1);
    act(() => void frames.run(3));
    expect(frames.waiting()).toBe(0);
    fireEvent.pointerLeave(root(), { pointerType: "mouse" });
    act(() => void frames.run(0.5));
    expect(frames.waiting()).toBe(1);
    act(() => void frames.run(3));
    expect(frames.waiting()).toBe(0);
  });

  it("stops while it is off screen", async () => {
    await drawn();
    fireEvent.pointerMove(root(), { clientX: 200, clientY: 150, pointerType: "mouse" });
    act(() => observeScreen.hide(root()));
    expect(frames.waiting()).toBe(0);
  });

  it("resolves the whole image on hover with trigger hover, and on keyboard focus with any", async () => {
    await drawn({ effect: "stages", trigger: "hover" });
    fireEvent.pointerEnter(root(), { clientX: 20, clientY: 20, pointerType: "mouse" });
    act(() => void frames.run(4));
    expect(screen.getByRole("status")).toHaveTextContent("Ready");
  });

  it("resolves the whole image on keyboard focus", async () => {
    await drawn({ effect: "stages" });
    act(() => root().focus());
    act(() => void frames.run(4));
    expect(screen.getByRole("status")).toHaveTextContent("Ready");
  });

  it("resolves as it is scrolled to the middle of the screen with trigger scroll", async () => {
    const place = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
    place.mockReturnValue(new DOMRect(0, window.innerHeight, 400, 300));
    await drawn({ effect: "stages", trigger: "scroll" });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    place.mockReturnValue(new DOMRect(0, window.innerHeight / 2 - 150, 400, 300));
    fireEvent.scroll(document);
    act(() => void frames.run(4));
    expect(screen.getByRole("status")).toHaveTextContent("Ready");
  });

  it("goes through the stages in the same frame, and announces only the end, once", async () => {
    const { container } = await drawn({ effect: "stages", trigger: "hover", linger: 0 });
    const chip = () => container.querySelector("[data-stage]")?.parentElement?.textContent;
    expect(chip()).toBe("Queued");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    act(() => void frames.run(1));
    expect(chip()).toBe("Rendering");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => void frames.run(3));
    expect(chip()).toBe("Ready");
    const said = screen.getByRole("status").firstChild;
    fireEvent.pointerLeave(root(), { pointerType: "mouse" });
    act(() => void frames.run(4));
    expect(chip()).toBe("Queued");
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    act(() => void frames.run(4));
    // The same words stay there, so they aren't said again.
    expect(screen.getByRole("status").firstChild).toBe(said);
  });

  it.each(["pulli", "stipple", "pixel", "blur", "stages"] as const)(
    "draws %s in one ink and in four, from both images",
    async (effect) => {
      await drawn({ effect, swap: true, swapSrc: "/fern.webp", swapAlt: "Fern", mode: "four-ink" });
      expect(root()).toHaveAttribute("data-reveal", effect);
      expect(calls.length).toBeGreaterThan(0);
      fireEvent.pointerEnter(root(), { clientX: 5, clientY: 5, pointerType: "mouse" });
      fireEvent.pointerMove(root(), { clientX: 200, clientY: 150, pointerType: "mouse" });
      act(() => void frames.run(8));
      expect(frames.waiting()).toBe(0);
    },
  );

  it("reveals a second image under the first with swap", async () => {
    await drawn({ swap: true, swapSrc: "/fern.webp", swapAlt: "Fern leaves" });
    const [first, second] = screen.getAllByRole("img");
    expect(first).toHaveAccessibleName("A snow leopard");
    expect(second).toHaveAccessibleName("Fern leaves");
    // The drawing covers the second one, so it is there to be uncovered.
    expect(second).not.toHaveAttribute("data-waiting");
  });

  it.each([
    ["reduced motion", () => systemReduces(true)],
    ["a touch screen", coarse],
  ])("shows the full image with nothing over it for %s", async (_, set) => {
    set();
    const { container } = show({ swap: true, swapSrc: "/fern.webp" });
    await act(async () => {});
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByRole("img", { name: "A snow leopard" })).toBeVisible();
    // The second one still shows on hover, at once.
    const second = container.querySelectorAll("img")[1];
    expect(second).toHaveAttribute("data-waiting");
    fireEvent.pointerEnter(root(), { pointerType: "mouse" });
    expect(second).not.toHaveAttribute("data-waiting");
  });

  it("shows the plain image where it can't be drawn", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container } = show();
    await waitFor(() => expect(container.querySelector("canvas")).toBeNull());
    expect(screen.getByRole("img", { name: "A snow leopard" })).toBeVisible();
  });
});
