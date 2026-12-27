// @vitest-environment jsdom

import { componentNames } from "@internal/ui/names";
import { motionPresets } from "@kolamui/motion";
import { beforeEach, describe, expect, it } from "vitest";
import { propsFromQuery, settingsFromQuery, settingsQuery } from "./components/preview-query";
import type { PlaygroundControl } from "./live-playground/controls";
import {
  expandedHref,
  expandedSegment,
  itemHref,
  keepForBack,
  markExpanded,
  restoreFromBack,
} from "./live-playground/expanded";

const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const search = () => window.location.search;

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/effects/marquee?speed=fast");
});

describe("US-MOT-68 Expand any playground to a full-width page", () => {
  it("puts the settings in both addresses", () => {
    expect(expandedHref("/effects/marquee", "speed=fast")).toBe(
      "/effects/marquee/playground?speed=fast",
    );
    expect(expandedHref("/motion/pop", "")).toBe("/motion/pop/playground");
    expect(itemHref("/effects/marquee", "speed=fast")).toBe("/effects/marquee?speed=fast");
  });

  it("has no item or motion preset named playground, whose address the old page keeps", () => {
    expect(componentNames).not.toContain(expandedSegment);
    expect(Object.keys(motionPresets)).not.toContain(expandedSegment);
  });

  it("brings the expanded page's latest settings back with the browser's Back, once", () => {
    markExpanded(click);
    keepForBack("/effects/marquee", "speed=slow");
    keepForBack("/effects/marquee", "speed=slow&gap=lg");
    restoreFromBack();
    expect(search()).toBe("?speed=slow&gap=lg");
    window.history.replaceState(window.history.state, "", "/effects/marquee?speed=fast");
    restoreFromBack();
    expect(search()).toBe("?speed=fast");
  });

  it("leaves a later visit, another item and a new tab's click alone", () => {
    markExpanded(click);
    keepForBack("/effects/glow-card", "glow=chart-2");
    restoreFromBack();
    expect(search()).toBe("?speed=fast");

    keepForBack("/effects/marquee", "speed=slow");
    window.history.pushState(null, "", "/effects/marquee");
    restoreFromBack();
    expect(search()).toBe("");

    window.sessionStorage.clear();
    markExpanded({ ...click, metaKey: true });
    keepForBack("/effects/marquee", "speed=slow");
    restoreFromBack();
    expect(search()).toBe("");
  });

  it("writes a component's stage settings, at their defaults too, and its changed props", () => {
    const settings = {
      theme: "peacock",
      look: "glass",
      mode: "dark",
      device: "phone",
      primitives: "radix",
      railTab: "props",
    } as const;
    const query = new URLSearchParams(settingsQuery(settings, { loading: true, size: "lg" }));
    expect(query.toString()).toBe(
      "theme=peacock&look=glass&mode=dark&device=phone&primitives=radix&view=single&p.loading=true&p.size=lg",
    );
    expect(settingsFromQuery(query, ["kolam", "peacock"])).toEqual(settings);
    const controls: PlaygroundControl[] = [
      { prop: "loading", label: "Loading", control: "toggle", default: false },
    ];
    expect(propsFromQuery(controls, query)).toEqual({ loading: true });
    // With Style open the stage shows the example, so no prop is written.
    expect(settingsQuery({ ...settings, railTab: "style" }, { loading: true }).at(-1)).toEqual([
      "view",
      "example",
    ]);
  });

  it("leaves out settings the stage can't take", () => {
    const bad = "theme=x%22%3E&look=shiny&mode=dim&device=watch&primitives=own&view=all";
    expect(settingsFromQuery(new URLSearchParams(bad), ["kolam"])).toEqual({});
  });
});
