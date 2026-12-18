import { describe, expect, it } from "vitest";
import { componentNames } from "../src/names";
import {
  quietContrast,
  quietRects,
  quietShare,
  quietStrength,
  quietTextRatio,
} from "../system/quiet-zone";

const white = [255, 255, 255] as const;
const ink = [20, 20, 30] as const;
const muted = [100, 100, 110] as const;
const pink = [219, 39, 119] as const;
const rect = { left: 100, top: 100, right: 300, bottom: 200 };
const zone = { shape: "box", padding: 0, feather: 80 } as const;

describe("US-MOT-47 names", () => {
  it("keeps only the new names of the renamed items", () => {
    expect(componentNames).toEqual(expect.arrayContaining(["glow-card", "number-roll"]));
    for (const old of ["spotlight-card", "number-ticker"])
      expect(componentNames).not.toContain(old);
  });
});

describe("US-MOT-47 quiet zone", () => {
  it("lets a background keep just the strength that leaves the text readable", () => {
    const strength = quietStrength(white, [pink, ink], [ink, muted]);
    expect(strength).toBeGreaterThan(0);
    expect(strength).toBeLessThan(1);
    for (const color of [pink, ink]) {
      const under = white.map(
        (channel, c) => channel + ((color[c] as number) - channel) * strength,
      ) as unknown as typeof white;
      expect(quietContrast(ink, under)).toBeGreaterThanOrEqual(quietTextRatio - 0.01);
      expect(quietContrast(muted, under)).toBeGreaterThanOrEqual(quietTextRatio - 0.01);
    }
  });

  it("leaves a background that never hurts the text at full strength", () => {
    expect(quietStrength(white, [[250, 250, 250]], [ink])).toBe(1);
    expect(quietStrength(white, [], [ink])).toBe(1);
  });

  it.each(["box", "ellipse"] as const)(
    "is quiet inside a %s and eases out over the feather",
    (shape) => {
      const share = (x: number) => quietShare(x, 150, [rect], { ...zone, shape });
      expect(share(200)).toBe(1);
      expect(share(299)).toBe(1);
      expect(share(340)).toBeGreaterThan(0);
      expect(share(340)).toBeLessThan(1);
      expect(share(500)).toBe(0);
    },
  );

  it("covers all of a dot that reaches into the zone", () => {
    const share = (reach: number) => quietShare(304, 150, [rect], { ...zone, reach });
    expect(share(0)).toBeLessThan(1);
    expect(share(5)).toBe(1);
  });

  it("keeps the first four marked elements quiet", () => {
    const box = document.createElement("div");
    for (let index = 0; index < 6; index++) {
      const marked = document.createElement("p");
      marked.dataset.quiet = "";
      marked.getBoundingClientRect = () =>
        ({
          left: index * 10,
          top: 0,
          right: index * 10 + 5,
          bottom: 5,
          width: 5,
          height: 5,
        }) as DOMRect;
      box.append(marked);
    }
    expect(quietRects(box, 8)).toHaveLength(4);
    expect(quietRects(box, 8)[1]).toEqual({ left: 2, top: -8, right: 23, bottom: 13 });
  });
});
