import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextRing } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const ring = () => screen.getByTestId("ring");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("US-MOT-25 TextRing", () => {
  it("turns once every --duration-ambient, one way or the other", () => {
    const played = recordAnimations();
    const { rerender } = render(<TextRing text="Made with Kolam · " data-testid="ring" />);
    act(() => observeScreen.show(ring()));
    wait(1000);
    expect(played[0]?.options).toMatchObject({
      duration: 12000,
      iterations: Number.POSITIVE_INFINITY,
    });
    expect(played[0]?.animation.playbackRate).toBe(1);
    rerender(<TextRing text="Made with Kolam · " direction="anticlockwise" data-testid="ring" />);
    wait(1000);
    expect(played[0]?.animation.playbackRate).toBe(-1);
  });

  it("sets its text round a circle", () => {
    render(<TextRing text="Made with Kolam · " data-testid="ring" />);
    const [way, words] = [ring().querySelector("path"), ring().querySelector("textPath")];
    expect(words).toHaveTextContent("Made with Kolam ·");
    expect(words?.getAttribute("href")).toBe(`#${way?.id}`);
  });

  it("eases to a stop under the pointer and by its button, and turns again", () => {
    const played = recordAnimations();
    render(<TextRing text="Made with Kolam · " data-testid="ring" />);
    act(() => observeScreen.show(ring()));
    wait(1000);
    const turn = played[0]?.animation;
    fireEvent.pointerEnter(ring());
    wait(100);
    expect(turn?.playbackRate).toBeGreaterThan(0);
    expect(turn?.playbackRate).toBeLessThan(1);
    wait(1000);
    expect(turn?.playState).toBe("paused");
    fireEvent.pointerLeave(ring());
    wait(1000);
    expect(turn?.playState).toBe("running");
    fireEvent.click(screen.getByRole("button", { name: "Pause the ring" }));
    wait(1000);
    expect(turn?.playState).toBe("paused");
    fireEvent.click(screen.getByRole("button", { name: "Turn the ring" }));
    wait(1000);
    expect(turn?.playState).toBe("running");
  });

  it("stops off screen", () => {
    const played = recordAnimations();
    render(<TextRing text="Made with Kolam · " data-testid="ring" />);
    act(() => observeScreen.show(ring()));
    wait(1000);
    act(() => observeScreen.hide(ring()));
    expect(played[0]?.animation.playState).toBe("paused");
  });

  it("is read once as plain text", async () => {
    vi.useRealTimers();
    const { container } = render(<TextRing text="Made with Kolam · " />);
    const read = container.querySelector("[data-slot=text-ring] > .sr-only");
    expect(read).toHaveTextContent("Made with Kolam ·");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stands still with no button under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<TextRing text="Made with Kolam · " data-testid="ring" />);
    act(() => observeScreen.show(ring()));
    wait(1000);
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    const before = played.length;
    render(
      <MotionConfig reducedMotion="always">
        <TextRing text="Made with Kolam · " data-testid="ring" />
      </MotionConfig>,
    );
    wait(1000);
    expect([before, played.length]).toEqual([0, 0]);
  });
});
