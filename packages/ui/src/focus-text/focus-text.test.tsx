import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { FocusText } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const line = () => screen.getByTestId("line");
const sharp = () => line().querySelector("[data-sharp]")?.textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("US-MOT-22 FocusText", () => {
  it("moves focus across the words one at a time, once, with the others blurred 2 px", () => {
    render(<FocusText text="Design with care" data-testid="line" />);
    expect(line().style.getPropertyValue("--k-blur")).toBe("2px");
    act(() => observeScreen.show(line()));
    for (const word of ["Design", "with", "care"]) {
      expect(sharp()).toBe(word);
      expect(line()).toHaveAttribute("data-blurred");
      wait(600);
    }
    expect(line()).not.toHaveAttribute("data-blurred");
    wait(5000);
    expect(line()).not.toHaveAttribute("data-blurred");
  });

  it("goes round with loop, and a button pauses it with every word sharp", () => {
    render(<FocusText text="Design well" loop data-testid="line" />);
    act(() => observeScreen.show(line()));
    wait(600);
    wait(600);
    expect(sharp()).toBe("Design");
    fireEvent.click(screen.getByRole("button", { name: "Pause the text" }));
    expect(line()).not.toHaveAttribute("data-blurred");
    expect(screen.getByRole("button", { name: "Play the text" })).toBeInTheDocument();
  });

  it("glides four brackets from word to word with frame, and none without", () => {
    const played = recordAnimations();
    const { rerender } = render(<FocusText text="Design well" data-testid="line" />);
    expect(line().querySelector("[data-frame]")).toBeNull();
    rerender(<FocusText text="Design well" frame data-testid="line" />);
    const corners = line().querySelector("[data-frame]")?.children;
    expect(corners).toHaveLength(4);
    expect(line().style.getPropertyValue("--k-frame")).toBe("var(--accent)");
    act(() => observeScreen.show(line()));
    // They appear on the first word, then glide to the next.
    expect(played).toHaveLength(0);
    wait(600);
    expect(played.map(({ node }) => node)).toEqual([...(corners ?? [])]);
  });

  it("stands still off screen", () => {
    render(<FocusText text="Design well" data-testid="line" />);
    act(() => observeScreen.show(line()));
    act(() => observeScreen.hide(line()));
    wait(5000);
    expect(sharp()).toBe("Design");
  });

  it("is read once as plain text", async () => {
    vi.useRealTimers();
    const { container } = render(<FocusText as="h2" text="Design well" loop />);
    expect(screen.getByRole("heading", { name: "Design well" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows every word sharp with no brackets under reduced motion", () => {
    systemReduces(true);
    const { unmount } = render(<FocusText text="Design well" frame loop data-testid="line" />);
    act(() => observeScreen.show(line()));
    expect(line()).not.toHaveAttribute("data-blurred");
    expect(line().querySelector("[data-frame]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <FocusText text="Design well" data-testid="line" />
      </MotionConfig>,
    );
    expect(line()).toHaveAttribute("data-still");
  });
});
