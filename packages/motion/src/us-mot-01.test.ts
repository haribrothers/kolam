import { describe, expect, it } from "vitest";
import manifest from "../package.json";
import * as motion from "./index";

describe("US-MOT-01", () => {
  it("exports the wrappers, the config and the reduced-motion hook", () => {
    for (const name of ["Motion", "MotionList", "MotionConfig", "useReducedMotion"]) {
      expect(typeof (motion as Record<string, unknown>)[name], name).toBe("function");
    }
  });

  it("ships the presets as one CSS entry, the only file with side effects", () => {
    expect(manifest.exports["./styles.css"]).toBe("./dist/styles.css");
    expect(manifest.sideEffects).toEqual(["./dist/styles.css"]);
  });

  it("takes React as a peer and Motion as a dependency it loads on demand", () => {
    expect(manifest.peerDependencies.react).toBe("^19");
    expect(manifest.peerDependencies["react-dom"]).toBe("^19");
    expect(manifest.dependencies).toEqual({ motion: expect.any(String) });
  });
});
