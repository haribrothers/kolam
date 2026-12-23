import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { createTurn, nearestAngle, type TurnSettings, useTurn } from "./turn";
import { TurnButtons } from "./turn-buttons";

/** Moves a turn on at 60 frames a second, and says for how long it moved. */
const run = (turn: ReturnType<typeof createTurn>, seconds: number) => {
  for (let at = 0; at < seconds; at += 1 / 60) {
    if (!turn.move(1 / 60, at * 1000)) return at;
  }
  return seconds;
};
const wide: TurnSettings = { perPixel: 0.01, limits: [-1, 1] };

describe("US-MOT-44 the shared turn of a 3D scene", () => {
  it("carries on after a throw and stops within 1.2 seconds, however hard it is thrown", () => {
    for (const speed of [1, 4, 400]) {
      const turn = createTurn(() => wide);
      turn.grab();
      turn.letGo({ yaw: speed, tilt: 0 });
      const lasted = run(turn, 5);
      expect(turn.yaw).toBeGreaterThan(speed === 1 ? 0.2 : 1);
      expect(lasted).toBeLessThanOrEqual(1.25);
    }
  });

  it("stops with the hand when it doesn't coast", () => {
    const turn = createTurn(() => ({ ...wide, coast: 0 }));
    turn.grab();
    turn.letGo({ yaw: 5, tilt: 0 });
    run(turn, 3);
    expect(turn.yaw).toBeCloseTo(0, 2);
  });

  it("goes the short way round, and lands where it was sent", () => {
    expect(nearestAngle(0.2, Math.PI * 2 - 0.2)).toBeCloseTo(-0.2);
    const turn = createTurn(() => wide, { yaw: 0.2 });
    turn.to({ yaw: Math.PI * 2 - 0.2 });
    run(turn, 4);
    expect(turn.yaw).toBeCloseTo(-0.2);
  });

  it("never rests past its limits, though a hand can pull it a little further", () => {
    const turn = createTurn(() => wide);
    turn.grab();
    turn.drag({ yaw: 0, tilt: 3 });
    run(turn, 1);
    expect(turn.tilt).toBeGreaterThan(1);
    expect(turn.tilt).toBeLessThan(1.15);
    turn.letGo({ yaw: 0, tilt: 2 });
    run(turn, 4);
    expect(turn.tilt).toBeCloseTo(1);
  });

  it("lands on the place it is given for the end of a throw", () => {
    const turn = createTurn(() => ({
      ...wide,
      land: ({ yaw }) => ({ yaw: Math.round(yaw), tilt: 0 }),
    }));
    turn.grab();
    turn.letGo({ yaw: 6, tilt: 0 });
    run(turn, 4);
    expect(turn.yaw).toBe(2);
  });

  it("turns by itself, and waits a while after a hand", () => {
    const turn = createTurn(() => ({ ...wide, drift: 0.5, patience: 1 }));
    run(turn, 3);
    expect(turn.yaw).toBeGreaterThan(0.8);
    turn.by(0.5);
    run(turn, 0.9);
    const rested = turn.yaw;
    run(turn, 2);
    expect(turn.yaw).toBeGreaterThan(rested + 0.2);
  });

  it("asks for frames only while it has somewhere to go", () => {
    const wake = vi.fn();
    const turn = createTurn(() => wide, {}, undefined, wake);
    expect(turn.move(1 / 60, 0)).toBe(false);
    expect(wake).not.toHaveBeenCalled();
    turn.by(1);
    expect(wake).toHaveBeenCalled();
    run(turn, 4);
    expect(turn.move(1 / 60, 0)).toBe(false);
  });

  const made: { turn?: ReturnType<typeof createTurn> } = {};
  function Scene({ onOpen }: { onOpen?: () => void }) {
    const host = useRef<HTMLDivElement | null>(null);
    const { turn, pointer, keys, step } = useTurn(host, wide, { wake: () => {} });
    made.turn = turn;
    return (
      <div ref={host}>
        {/* biome-ignore lint/a11y/useSemanticElements: it stands in for a scene */}
        <div
          role="group"
          aria-label="Scene"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn it from here
          tabIndex={0}
          onKeyDown={keys}
          {...pointer}
        >
          <button type="button" onClick={onOpen}>
            Open
          </button>
        </div>
        <TurnButtons onTurn={step} />
      </div>
    );
  }
  const drag = (pointerType: string, dx: number, dy: number) => {
    const scene = screen.getByRole("group", { name: "Scene" });
    fireEvent.pointerDown(scene, {
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: 100,
      pointerType,
    });
    for (const share of [0.3, 0.6, 1]) {
      fireEvent.pointerMove(scene, {
        pointerId: 1,
        clientX: 100 + dx * share,
        clientY: 100 + dy * share,
        pointerType,
      });
    }
  };

  it("turns with the arrow keys and with the Turn left and Turn right buttons", () => {
    render(<Scene />);
    fireEvent.keyDown(screen.getByRole("group", { name: "Scene" }), { key: "ArrowRight" });
    run(made.turn as never, 4);
    const one = made.turn?.yaw ?? 0;
    expect(one).toBeGreaterThan(0.3);
    fireEvent.click(screen.getByRole("button", { name: "Turn left" }));
    run(made.turn as never, 4);
    expect(made.turn?.yaw).toBeCloseTo(0);
    fireEvent.click(screen.getByRole("button", { name: "Turn right" }));
    run(made.turn as never, 4);
    expect(made.turn?.yaw).toBeCloseTo(one);
  });

  it("follows a drag, and leaves a finger that goes up or down to the page", () => {
    render(<Scene />);
    drag("touch", 4, 90);
    expect(made.turn?.held).toBe(false);
    fireEvent.pointerCancel(screen.getByRole("group", { name: "Scene" }), { pointerId: 1 });
    drag("touch", 100, 10);
    expect(made.turn?.held).toBe(true);
    run(made.turn as never, 1);
    expect(made.turn?.yaw).toBeGreaterThan(0.5);
  });

  it("holds back the click that ends a drag, and lets a plain one through", () => {
    const open = vi.fn();
    render(<Scene onOpen={open} />);
    drag("mouse", 80, 0);
    fireEvent.pointerUp(screen.getByRole("group", { name: "Scene" }), { pointerId: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(open).toHaveBeenCalledOnce();
  });
});
