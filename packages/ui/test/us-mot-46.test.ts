// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { controls as ember } from "../src/ember-field/controls";
import { createEmberField } from "../src/ember-field/ember-field.engine";
import { controls as fabric } from "../src/fabric-flow/controls";
import { createFabricFlow } from "../src/fabric-flow/fabric-flow.engine";
import { controls as kolam } from "../src/kolam-flow/controls";
import { createKolamFlow } from "../src/kolam-flow/kolam-flow.engine";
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

  it("kolam-flow draws each of its four styles, and bends toward the pointer when asked", () => {
    const styles = ["lines", "pinched", "fibres", "twists"] as const;
    const drawn = styles.map(
      (style) => shaderAt(createKolamFlow, kolam, { style }).play(0).uStyle?.[0],
    );
    expect(drawn).toEqual([0, 1, 2, 3]);
    const pointer = { x: 600, y: 100, vx: 0, vy: 0, inside: true };
    const bent = shaderAt(createKolamFlow, kolam, { followPointer: true }, { pointer }).play(2);
    expect(bent.uPointer?.[0]).toBeCloseTo(1.5, 1);
    expect(bent.uPointer?.[2]).toBeGreaterThan(0.9);
  });

  it("ember-field draws each of its three styles, and scan lines that never move", () => {
    const styles = ["currents", "wave", "swirl"] as const;
    const drawn = styles.map(
      (style) => shaderAt(createEmberField, ember, { style }).play(0).uStyle?.[0],
    );
    expect(drawn).toEqual([0, 1, 2]);
    const crt = shaderAt(createEmberField, ember, { finish: "crt" });
    expect(crt.play(0).uScan).toEqual([1]);
    expect(crt.play(3).uScan).toEqual([1]);
  });

  it("draws in the theme's colours, and again in new ones when the theme changes", () => {
    const { scene, play } = shaderAt(createEmberField, ember);
    const before = play(0).uColors?.slice(0, 3);
    scene.palette.colors[0] = [255, 0, 0];
    expect(play(0).uColors?.slice(0, 3)).toEqual([1, 0, 0]);
    expect(before).not.toEqual([1, 0, 0]);
  });
});
