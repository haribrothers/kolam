import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { HoldToConfirm } from ".";

interface Run {
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  onfinish: (() => void) | null;
  cancel: () => void;
}
let runs: Run[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  runs = [];
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      const run: Run = { keyframes, options, onfinish: null, cancel: vi.fn() };
      runs.push(run);
      return run;
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  // biome-ignore lint/performance/noDelete: jsdom has no Web Animations, so the stub goes again.
  delete (Element.prototype as { animate?: unknown }).animate;
});

const button = () => screen.getByRole("button", { name: "Hold to archive" });
const fill = () => button().querySelector("[data-motion-essential]") as HTMLElement;
const finish = () => act(() => runs.at(-1)?.onfinish?.());

describe("US-MOT-40 HoldToConfirm", () => {
  it("is a button named by its label, described as press and hold to confirm", async () => {
    const { container } = render(<HoldToConfirm>Hold to archive</HoldToConfirm>);
    expect(button()).toHaveAccessibleDescription("Press and hold to confirm.");
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("fills across over 1.2 s while the pointer is held, then runs onConfirm once", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm onConfirm={onConfirm}>Hold to archive</HoldToConfirm>);
    fireEvent.pointerDown(button(), { button: 0, pointerId: 1 });
    const grow = runs.at(-1);
    expect(grow?.keyframes).toEqual([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }]);
    expect(grow?.options.duration).toBe(1200);
    expect(grow?.options.easing).toBe("linear");
    expect(onConfirm).not.toHaveBeenCalled();
    finish();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("fills while Enter or Space is held, and a plain click does nothing", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm onConfirm={onConfirm}>Hold to archive</HoldToConfirm>);
    fireEvent.click(button());
    expect(runs).toHaveLength(0);
    for (const key of ["Enter", " "]) {
      fireEvent.keyDown(button(), { key });
      expect(runs.at(-1)?.keyframes.at(-1)).toEqual({ transform: "scaleX(1)" });
      fireEvent.keyUp(button(), { key });
    }
    fireEvent.keyDown(button(), { key: "Enter" });
    finish();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("empties the fill when let go early, and nothing runs", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm onConfirm={onConfirm}>Hold to archive</HoldToConfirm>);
    fireEvent.pointerDown(button(), { button: 0, pointerId: 1 });
    const grow = runs.at(-1);
    fill().style.transform = "matrix(0.5, 0, 0, 1, 0, 0)";
    fireEvent.pointerUp(button(), { pointerId: 1 });
    expect(grow?.cancel).toHaveBeenCalled();
    expect(runs.at(-1)?.keyframes).toEqual([
      { transform: "scaleX(0.5)" },
      { transform: "scaleX(0)" },
    ]);
    // The cancelled fill never reports finishing, so nothing runs.
    grow?.onfinish?.();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("takes a hold of 0.6 to 3 s", () => {
    render(<HoldToConfirm duration={9}>Hold to archive</HoldToConfirm>);
    fireEvent.pointerDown(button(), { button: 0, pointerId: 1 });
    expect(runs.at(-1)?.options.duration).toBe(3000);
  });

  it("fills in primary at 20%, and still fills with reduced motion", () => {
    render(<HoldToConfirm>Hold to archive</HoldToConfirm>);
    expect(fill()).toHaveClass("bg-primary/20");
    expect(fill()).toHaveAttribute("data-motion-essential");
    expect(fill()).toHaveAttribute("aria-hidden", "true");
    expect(fill().className).not.toMatch(/motion-reduce/);
  });

  it("shows the done label for a moment once confirmed", () => {
    render(<HoldToConfirm doneLabel="Archived">Hold to archive</HoldToConfirm>);
    fireEvent.pointerDown(button(), { button: 0, pointerId: 1 });
    finish();
    expect(screen.getByRole("button")).toHaveTextContent("Archived");
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.getByRole("button")).toHaveTextContent("Hold to archive");
  });
});
