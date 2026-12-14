// @vitest-environment jsdom
import { motionPresets } from "@kolamui/motion";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PresetScene, presetScenes } from "./scenes";

afterEach(() => cleanup());

const builtIn = Object.keys(motionPresets);

describe("US-MOT-06 every preset has a gallery scene", () => {
  it.each(builtIn)("%s has a scene", (name) => {
    expect(presetScenes[name as keyof typeof presetScenes], `${name} has no scene`).toBeDefined();
  });

  it("has no scene for a preset the package doesn't have", () => {
    expect(Object.keys(presetScenes).sort()).toEqual([...builtIn].sort());
  });

  it.each(builtIn)("%s's poster frame holds still; playing, the preset runs on it", (name) => {
    const poster = render(<PresetScene preset={name} play={0} />);
    expect(poster.container.querySelector("[data-moving]"), name).not.toBeNull();
    expect(poster.container.querySelector("[data-motion]"), name).toBeNull();
    poster.unmount();

    const playing = render(<PresetScene preset={name} play={1} />);
    const moving = playing.container.querySelectorAll("[data-moving]");
    expect(moving.length, name).toBeGreaterThan(0);
    for (const element of moving) expect(element.getAttribute("data-motion")).toBe(name);
  });
});
