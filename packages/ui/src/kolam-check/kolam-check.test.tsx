import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { KolamCheck } from ".";

const tokens = { "--duration-slower": "480ms", "--duration-base": "200ms" };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

function Check(props: Parameters<typeof KolamCheck>[0]) {
  return (
    <div style={tokens as never}>
      <KolamCheck data-testid="check" {...props} />
    </div>
  );
}

const check = () => screen.getByTestId("check");
const announced = () => check().querySelector("[aria-live=polite]");
const lines = () => [...check().querySelectorAll("path")];

describe("US-MOT-12 KolamCheck", () => {
  it("draws a loop, then a check mark, in the success colour, hidden from screen readers", async () => {
    vi.useRealTimers();
    const { container } = render(<Check />);
    expect(check().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const [loop, tick] = lines();
    expect(loop?.getAttribute("class")).toContain("stroke-success");
    expect(tick?.getAttribute("class")).toContain("stroke-success");
    // The loop traces in --duration-slower; the tick waits for it, then draws.
    expect(loop?.getAttribute("class")).toContain(
      "animate-[kolam-check-draw_var(--duration-slower)_var(--ease-in-out)_both]",
    );
    expect(tick?.getAttribute("class")).toContain(
      "animate-[kolam-check-draw_var(--duration-base)_var(--ease-in-out)_var(--duration-slower)_both]",
    );
    expect(loop?.getAttribute("pathLength")).toBe("1");
    expect(loop?.getAttribute("d")?.match(/M/g)).toHaveLength(1);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("announces its label once, through a polite live region, when the check is drawn", () => {
    const { rerender } = render(<Check label="Theme published" />);
    expect(announced()).toHaveAttribute("aria-atomic", "true");
    // The region is there from the start, empty, so the label is read when it arrives.
    expect(announced()).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(479));
    expect(announced()).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(200));
    expect(announced()).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(1));
    expect(announced()).toHaveTextContent("Theme published");
    // Nothing changes again, so nothing is read again.
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(announced() as Node, { childList: true, characterData: true, subtree: true });
    rerender(<Check label="Theme published" />);
    act(() => vi.advanceTimersByTime(5000));
    observer.disconnect();
    expect(changes).toEqual([]);
    expect(check().querySelectorAll("[aria-live]")).toHaveLength(1);
  });

  it('says "Done" when it has no label of its own', () => {
    render(<Check />);
    act(() => vi.advanceTimersByTime(680));
    expect(announced()).toHaveTextContent("Done");
  });

  it("shows its final frame at once with reduced motion, and announces at once", () => {
    systemReduces(true);
    const { unmount } = render(<Check label="Theme published" />);
    expect(check()).toHaveAttribute("data-still", "");
    expect(announced()).toHaveTextContent("Theme published");
    for (const line of lines()) {
      expect(line.getAttribute("class")).toContain("group-data-still/kolam-check:animate-none");
      expect(line.getAttribute("class")).toContain("motion-reduce:animate-none");
    }
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <Check label="Saved" />
      </MotionConfig>,
    );
    expect(check()).toHaveAttribute("data-still", "");
    expect(announced()).toHaveTextContent("Saved");
  });

  it("is 24, 40 and 64 px square, 40 by default", () => {
    const { rerender } = render(<Check />);
    expect(check().className).toMatch(/\bsize-10\b/);
    rerender(<Check size={24} />);
    expect(check().className).toMatch(/\bsize-6\b/);
    rerender(<Check size={64} />);
    expect(check().className).toMatch(/\bsize-16\b/);
  });
});
