import { describe, expect, it } from "vitest";
import { previewDevice, previewDevices, previewFit } from "./blocks.ts";

describe("US-BLK-06 Preview a block at desktop, tablet and phone widths", () => {
  it("previews at 1280, 768 and 390 px", () => {
    expect(previewDevices.map(({ label, width }) => `${label} ${width}`)).toEqual([
      "Desktop 1280",
      "Tablet 768",
      "Phone 390",
    ]);
  });

  it("scales a preview down to a narrower stage and never up", () => {
    expect(previewFit("desktop", 1280)).toEqual({ width: 1280, scale: 1 });
    expect(previewFit("desktop", 640)).toEqual({ width: 1280, scale: 0.5 });
    expect(previewFit("desktop", 1392)).toEqual({ width: 1392, scale: 1 });
    expect(previewFit("tablet", 1392)).toEqual({ width: 768, scale: 1 });
    expect(previewFit("phone", 1392)).toEqual({ width: 390, scale: 1 });
    expect(previewFit("phone", 195)).toEqual({ width: 390, scale: 0.5 });
  });

  it("reads a known device from the address, and the desktop from anything else", () => {
    expect(previewDevice("phone")).toBe("phone");
    expect(previewDevice("tablet")).toBe("tablet");
    expect(previewDevice("watch")).toBe("desktop");
    expect(previewDevice(null)).toBe("desktop");
    expect(previewDevice(null, "phone")).toBe("phone");
    expect(previewDevice("desktop", "phone")).toBe("desktop");
  });
});
