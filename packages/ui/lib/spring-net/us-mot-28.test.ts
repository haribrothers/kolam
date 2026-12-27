import { describe, expect, it } from "vitest";
import { springClock, springNet, springOf, springSpeed, springStep } from "./spring-net";

/** A net knocked in its middle and left alone for some seconds, drawn at a number of frames a second. */
const knocked = (seconds: number, frames: number, tension = 0.5, bounce = 0.5) => {
  const net = springNet(9, 9);
  const clock = springClock();
  net.speed[40 * 2] = 30;
  for (let i = 0; i < Math.round(seconds * frames); i++)
    clock(1 / frames, () => net.step(springOf(1.3, bounce), tension));
  return net;
};
const most = (values: Float32Array) =>
  values.reduce((sum, value) => Math.max(sum, Math.abs(value)), 0);

describe("US-MOT-28 spring net", () => {
  it("moves the same at any frame rate", () => {
    const usual = knocked(0.5, 60).moved;
    expect(most(usual)).toBeGreaterThan(0.01);
    for (const frames of [30, 120, 144, 24])
      for (const [i, value] of knocked(0.5, frames).moved.entries())
        expect(Math.abs(value - (usual[i] ?? 0)), `${frames}`).toBeLessThan(
          frames === 144 ? 0.1 : 1e-5,
        );
  });

  it("pulls on the neighbours, and further off with more tension", () => {
    const reached = (tension: number) =>
      knocked(0.1, 60, tension).moved.filter((value) => Math.abs(value) > 0.01).length;
    expect(reached(0)).toBe(1);
    expect(reached(0.2)).toBeGreaterThan(4);
    expect(reached(1)).toBeGreaterThan(reached(0.1));
  });

  it("is stable at its stiffest, and always comes to rest", () => {
    for (const tension of [0, 0.5, 1])
      for (const bounce of [0, 1]) {
        expect(most(knocked(0.5, 60, tension, bounce).moved)).toBeLessThan(5);
        expect(most(knocked(8, 60, tension, bounce).moved)).toBeLessThan(0.01);
      }
  });

  it("swings past its place when it bounces, and not when it doesn't", () => {
    const least = (bounce: number) => {
      const spring = springOf(1.2, bounce);
      let [off, speed, lowest] = [1, 0, 1];
      for (let i = 0; i < 2 / springStep; i++) {
        speed = springSpeed(speed, off, spring);
        off += speed * springStep;
        lowest = Math.min(lowest, off);
      }
      return lowest;
    };
    expect(least(0)).toBeGreaterThan(-0.01);
    expect(least(0.8)).toBeLessThan(-0.2);
  });

  it("makes up no more than a tenth of a second after a long wait", () => {
    let steps = 0;
    springClock()(5, () => steps++);
    expect(steps).toBe(Math.round(0.1 / springStep));
  });
});
