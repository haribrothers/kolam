// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { controls as fabric } from "../src/fabric-flow/controls";
import { createFabricFlow } from "../src/fabric-flow/fabric-flow.engine";
import { shaderAt } from "./gl";

afterEach(() => void vi.restoreAllMocks());

describe("US-MOT-46 the flowing shaders", () => {
  it("fabric-flow draws each of its six styles", () => {
    const styles = ["sheen", "satin", "sliced", "veil", "bends", "iridescent"] as const;
    const drawn = styles.map(
      (style) => shaderAt(createFabricFlow, fabric, { style }).play(0).uStyle?.[0],
    );
    expect(drawn).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
