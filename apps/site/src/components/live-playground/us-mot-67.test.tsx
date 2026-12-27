// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { defaultView, stageScopes, viewFromQuery, viewQuery } from "@/lib/live-playground/view";
import { AnimationPlayground } from "./animation-playground";
import { usePlaygroundState } from "./use-playground-state";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    // A wide window, where the rail sits beside the stage.
    matches: query === "(min-width: 640px)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

const themes = [{ id: "kolam", name: "Kolam" }];
const none: PlaygroundControl[] = [];

function Plain() {
  const state = usePlaygroundState({ controls: none, themes });
  return (
    <AnimationPlayground
      title="Plain"
      path="/effects/plain"
      state={state}
      controls={none}
      themes={themes}
      code=""
    >
      <p>The item</p>
    </AnimationPlayground>
  );
}

describe("US-MOT-67 Use one playground on every animation and component page", () => {
  it('says "Nothing to adjust here" on Props for an item with no control', () => {
    render(<Plain />);
    expect(screen.getByTestId("nothing-to-adjust").textContent).toBe("Nothing to adjust here");
    expect(screen.getByTestId("playground-stage").textContent).toBe("The item");
  });

  it("writes only what was picked, and always a picked mode", () => {
    const defaults = defaultView(false);
    expect(viewQuery({}, defaults)).toEqual([]);
    expect(
      viewQuery({ theme: "kolam", look: "flat", dir: "ltr", reduced: false }, defaults),
    ).toEqual([]);
    // The reader who opens the link may have the site in dark mode.
    expect(viewQuery({ mode: "light" }, defaults)).toEqual([["stage-mode", "light"]]);
  });

  it("reads back what it wrote, and leaves out what the stage can't take", () => {
    const picked = {
      theme: "peacock",
      look: "glass",
      mode: "high-contrast",
      dir: "rtl",
      reduced: true,
    } as const;
    const query = new URLSearchParams(viewQuery(picked, defaultView(true)));
    expect(viewFromQuery(query, ["kolam", "peacock"])).toEqual(picked);
    expect(viewFromQuery(query, ["kolam"])).toEqual({ ...picked, theme: undefined });
    expect(
      viewFromQuery(new URLSearchParams("stage-look=shiny&stage-mode=dim&stage-dir=up"), []),
    ).toEqual({});
  });

  it("puts the look on the stage with the mode, and none for the flat look", () => {
    const view = defaultView(false);
    expect(stageScopes({ ...view, look: "material" }).mode).toEqual({
      "data-mode": "light",
      "data-look": "material",
      dir: "ltr",
    });
    expect(stageScopes(view).mode).toEqual({ "data-mode": "light", dir: "ltr" });
  });
});
