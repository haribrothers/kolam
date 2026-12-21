import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { UndoAction } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const later = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("US-MOT-62 UndoAction", () => {
  it("shows an Undo button described by its message, and announces the message", async () => {
    vi.useRealTimers();
    const { container } = render(<UndoAction message="Theme deleted" />);
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toHaveAccessibleDescription("Theme deleted");
    expect(screen.getByRole("status")).toHaveTextContent("Theme deleted");
    expect(
      container.querySelector("[data-motion-essential] svg circle[pathLength]"),
    ).not.toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("calls onUndo once when Undo is activated, and leaves", async () => {
    const onUndo = vi.fn();
    const onExpire = vi.fn();
    render(<UndoAction onUndo={onUndo} onExpire={onExpire} data-testid="undo" />);
    const undo = screen.getByRole("button", { name: "Undo" });
    fireEvent.click(undo);
    fireEvent.click(undo);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("undo")).toHaveAttribute("data-leaving", "");
    later(6000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(screen.queryByTestId("undo")).toBeNull();
  });

  it("calls onExpire when the ring has emptied over 5 s, then leaves", () => {
    const onExpire = vi.fn();
    render(<UndoAction onExpire={onExpire} data-testid="undo" />);
    later(4900);
    expect(onExpire).not.toHaveBeenCalled();
    later(200);
    expect(onExpire).toHaveBeenCalledTimes(1);
    later(500);
    expect(screen.queryByTestId("undo")).toBeNull();
  });

  it("waits while the pointer is over it or focus is inside it", () => {
    const onExpire = vi.fn();
    render(<UndoAction onExpire={onExpire} data-testid="undo" />);
    const root = screen.getByTestId("undo");
    later(2000);
    fireEvent.pointerEnter(root);
    expect(root).toHaveAttribute("data-paused", "");
    later(10000);
    expect(onExpire).not.toHaveBeenCalled();
    fireEvent.pointerLeave(root);
    act(() => screen.getByRole("button", { name: "Undo" }).focus());
    later(10000);
    expect(onExpire).not.toHaveBeenCalled();
    act(() => screen.getByRole("button", { name: "Undo" }).blur());
    expect(root).not.toHaveAttribute("data-paused");
    later(3100);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("keeps the duration within 3 to 15 seconds", () => {
    const onExpire = vi.fn();
    render(<UndoAction duration={500} onExpire={onExpire} />);
    later(2900);
    expect(onExpire).not.toHaveBeenCalled();
    later(200);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("shows the seconds left as text with reduced motion, and the ring still empties", () => {
    render(
      <MotionConfig reducedMotion="always">
        <UndoAction />
      </MotionConfig>,
    );
    later(50);
    expect(screen.getByTestId("undo-seconds")).toHaveTextContent("5");
    later(2000);
    expect(screen.getByTestId("undo-seconds")).toHaveTextContent("3");
  });

  it("can be undone from the keyboard", async () => {
    vi.useRealTimers();
    const onUndo = vi.fn();
    render(<UndoAction onUndo={onUndo} />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
