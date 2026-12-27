// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PulliField } from "../src/pulli-field";
import { quietControls } from "../system/quiet-controls";
import { quietRects, quietShare, watchQuietZone } from "../system/quiet-zone";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const at = (left: number, top: number) =>
  ({ left, top, right: left + 100, bottom: top + 20, width: 100, height: 20 }) as DOMRect;

/** A background's box with its drawing and marked paragraphs, each placed by hand. */
function background(count: number) {
  const box = document.createElement("div");
  const drawing = document.createElement("div");
  box.append(drawing);
  const marked = Array.from({ length: count }, (_, index) => {
    const element = document.createElement("p");
    element.dataset.quiet = "";
    element.textContent = `Text ${index + 1}`;
    element.getBoundingClientRect = () => at(0, index * 40);
    box.append(element);
    return element;
  });
  document.body.append(box);
  return { box, drawing, marked };
}

const frame = () => new Promise(requestAnimationFrame);

describe("US-MOT-49 Keep text readable over a background with a quiet zone", () => {
  it("starts at soft, 16 px, 80 px and an ellipse, and says off is unprotected", () => {
    const read = (control: keyof typeof quietControls) => ({
      default: quietControls[control].parse(undefined),
      ...quietControls[control].meta(),
    });
    expect(read("quietZone")).toMatchObject({
      default: "soft",
      optionLabels: { off: "Off, unprotected" },
    });
    expect(read("quietPadding").default).toBe(16);
    expect(read("quietFeather").default).toBe(80);
    expect(read("quietShape").default).toBe("ellipse");
  });

  it("reaches 16 px past the marked element and eases back to full strength over 80 px", () => {
    const { box } = background(1);
    const rects = quietRects(box, 16);
    expect(rects).toEqual([{ left: -16, top: -16, right: 116, bottom: 36 }]);
    const zone = { shape: "box", padding: 16, feather: 80 } as const;
    const share = (x: number) => quietShare(x, 10, rects, zone);
    expect(share(115)).toBe(1);
    expect(share(156)).toBeCloseTo(0.5, 1);
    expect(share(197)).toBe(0);
    // The box's corner is rounded: it is less quiet there than beside it.
    const corner = quietShare(116, 36, rects, zone);
    expect(corner).toBeLessThan(quietShare(116, 10, rects, zone));
  });

  it("keeps the first four marked elements quiet and warns once with the names of the rest", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { box } = background(6);
    expect(quietRects(box, 0).map((rect) => rect.top)).toEqual([0, 40, 80, 120]);
    expect(warn).toHaveBeenCalledTimes(1);
    const [message] = warn.mock.calls[0] as [string];
    expect(message).toContain('<p> "Text 5", <p> "Text 6"');
    expect(message).not.toContain("Text 4");
    quietRects(box, 0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("says nothing with four, with the zone off, or in production", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    quietRects(background(4).box, 0);
    const { unmount } = render(
      <PulliField quietZone="off">
        {["a", "b", "c", "d", "e"].map((id) => (
          <button key={id} type="button" data-quiet="">
            {id}
          </button>
        ))}
      </PulliField>,
    );
    unmount();
    vi.stubEnv("NODE_ENV", "production");
    quietRects(background(5).box, 0);
    vi.unstubAllEnvs();
    expect(warn).not.toHaveBeenCalled();
  });

  it("follows a marked element that moves, within a frame, and leaves one that didn't alone", async () => {
    const { box, drawing, marked } = background(1);
    const onChange = vi.fn();
    const stop = watchQuietZone(box, drawing, onChange);
    expect(onChange).toHaveBeenCalledTimes(1);
    const [element] = marked as unknown as [HTMLElement];

    element.getBoundingClientRect = () => at(60, 0);
    element.style.transform = "translateX(60px)";
    await frame();
    expect(onChange).toHaveBeenCalledTimes(2);

    // A class that moves nothing, and a change in the drawing itself, ask for nothing.
    element.className = "font-semibold";
    await frame();
    drawing.style.opacity = "0.5";
    await frame();
    expect(onChange).toHaveBeenCalledTimes(2);

    // Where a transition leaves it counts too.
    element.getBoundingClientRect = () => at(90, 0);
    element.dispatchEvent(new Event("transitionend", { bubbles: true }));
    await frame();
    expect(onChange).toHaveBeenCalledTimes(3);

    stop();
    element.getBoundingClientRect = () => at(0, 0);
    element.style.transform = "";
    await frame();
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});
