import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { galleryPresets } from "./motion-gallery";
import {
  changedProps,
  defaultSettings,
  durationLabel,
  durationStep,
  easeCurve,
  easePath,
  loopNote,
  playgroundPreset,
  reducedNote,
  springHint,
} from "./motion-playground";

const presets = galleryPresets(motionPresets, tokens).map((preset) =>
  playgroundPreset(preset, tokens),
);
const preset = (name: string) => {
  const found = presets.find((item) => item.name === name);
  if (!found) throw new Error(name);
  return found;
};

describe("US-MOT-07 the motion playground", () => {
  it("offers all 22 presets", () => {
    expect(presets.map((item) => item.name)).toEqual(Object.keys(motionPresets));
  });

  it("plays stagger-list and collapse on a list, trace on the logo, the rest on the toast", () => {
    expect(preset("stagger-list").subject).toBe("list");
    expect(preset("collapse").subject).toBe("list");
    expect(preset("trace").subject).toBe("logo");
    const others = presets.filter(
      (item) => !["stagger-list", "collapse", "trace"].includes(item.name),
    );
    for (const item of others) expect(item.subject, item.name).toBe("toast");
  });

  it("runs Duration from 80 to 1200 ms in 20 ms steps, and trace from 480 to 1200 ms", () => {
    expect(durationStep).toBe(20);
    expect(preset("fade-up")).toMatchObject({ min: 80, max: 1200 });
    expect(preset("trace")).toMatchObject({ min: 480, max: 1200 });
    // A loop's own cycle is --duration-loop, so its slider reaches that far.
    expect(preset("pulse-ring")).toMatchObject({ min: 80, max: 1600, defaultDuration: 1600 });
    expect(durationLabel(320)).toBe("320 ms");
  });

  it("starts each preset at its own timing", () => {
    expect(defaultSettings(preset("fade-up"))).toMatchObject({ duration: 200, ease: "enter" });
    expect(defaultSettings(preset("fade-out"))).toMatchObject({ duration: 150, ease: "exit" });
    expect(defaultSettings(preset("slide-in"))).toMatchObject({ side: "inline-start" });
    expect(defaultSettings(preset("slide-out"))).toMatchObject({ side: "inline-end" });
    // trace eases in and out, which no Easing card offers.
    expect(defaultSettings(preset("trace")).ease).toBeUndefined();
  });

  it("adds a From row to slide-in and a To row to slide-out, and to nothing else", () => {
    expect(preset("slide-in").side?.prop).toBe("from");
    expect(preset("slide-out").side?.prop).toBe("to");
    const withSide = presets.filter((item) => item.side).map((item) => item.name);
    expect(withSide).toEqual(["slide-in", "slide-out"]);
  });

  it("passes on only the changes, and none for a spring", () => {
    const fadeUp = defaultSettings(preset("fade-up"));
    expect(changedProps(fadeUp)).toEqual({});
    expect(changedProps({ ...fadeUp, duration: 320, ease: "standard" })).toEqual({
      duration: 320,
      ease: "standard",
    });
    const slideIn = defaultSettings(preset("slide-in"));
    expect(changedProps({ ...slideIn, side: "top" })).toEqual({
      side: { prop: "from", value: "top" },
    });
    const pop = defaultSettings(preset("pop"));
    expect(preset("pop").spring).toBe(true);
    expect(changedProps({ ...pop, duration: 600, ease: "linear" })).toEqual({});
  });

  it("writes the notes", () => {
    expect(loopNote).toBe("Loops while shown.");
    expect(springHint).toBe("Springs set their own timing.");
    expect(reducedNote(tokens)).toBe(
      "With reduced motion on, every preset plays as a 120 ms fade.",
    );
  });

  it("draws each Easing card's curve from its token", () => {
    expect(easeCurve(tokens, "linear")).toEqual([0, 0, 1, 1]);
    expect(easeCurve(tokens, "enter")).toEqual([0, 0, 0.2, 1]);
    expect(easePath([0, 0, 0.2, 1], 32)).toBe("M0 32 C0 32 6.4 0 32 0");
    for (const ease of ["standard", "enter", "exit"] as const) {
      const value = tokens.motion.easing.find((token) => token.name === `ease-${ease}`)?.value;
      const numbers = String(value)
        .replace(/[^\d.,]/g, "")
        .split(",")
        .map(Number);
      expect(easeCurve(tokens, ease)).toEqual(numbers);
    }
  });
});
