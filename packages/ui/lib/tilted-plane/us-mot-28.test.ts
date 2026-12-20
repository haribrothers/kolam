import { describe, expect, it } from "vitest";
import { apply, type PlaneOptions, tiltedPlane } from "./tilted-plane";

const plane = (options: Partial<PlaneOptions> = {}) =>
  tiltedPlane({
    width: 800,
    height: 400,
    cell: 40,
    tiltX: 0,
    tiltY: 0,
    angle: 0,
    shift: [0, 0],
    ...options,
  });

describe("US-MOT-28 tilted plane", () => {
  it("lies flat with its middle in the middle of the box, unless it is turned", () => {
    const { to, from, till } = plane();
    expect(apply(to, [1, 0.5])).toEqual([0, 0]);
    expect(apply(to, [1.1, 0.5])[0]).toBeCloseTo(1);
    expect([...from, ...till].map(Math.round)).toEqual([-10, -5, 10, 5]);
    expect(apply(plane({ angle: 90 }).to, [1, 0.6])[0]).toBeCloseTo(1);
  });

  it("finds its way back from any place, however it leans", () => {
    for (const tiltX of [-50, 0, 50])
      for (const tiltY of [-50, 0, 50]) {
        const { to, back } = plane({ tiltX, tiltY, angle: 30, shift: [0.3, -0.2] });
        for (const place of [
          [0, 0],
          [2, 1],
          [0.4, 0.9],
        ] as const) {
          const [x, y] = apply(back, apply(to, place));
          expect(x).toBeCloseTo(place[0]);
          expect(y).toBeCloseTo(place[1]);
        }
      }
  });

  it("is smaller where it leans away", () => {
    const { back } = plane({ tiltX: 45 });
    const wide = (y: number) => apply(back, [1, y])[0] - apply(back, [0, y])[0];
    expect(Math.abs(wide(-4) - wide(4))).toBeGreaterThan(0.01);
  });
});
