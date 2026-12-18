// @vitest-environment jsdom
import type { EffectPreset } from "@kolamui/schema";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { playgroundCode } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { AnimationPlayground } from "./animation-playground";
import { usePlaygroundState } from "./use-playground-state";

let wide = true;
beforeEach(() => {
  wide = true;
  window.history.replaceState(null, "", "/effects/lamp");
  window.matchMedia = ((query: string) => ({
    matches: wide && query === "(min-width: 640px)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

const themes = [{ id: "kolam", name: "Kolam" }];
const controls: PlaygroundControl[] = [
  { prop: "reverse", label: "Reverse", group: "Movement", control: "toggle", default: false },
  { prop: "boost", label: "Boost", group: "Movement", control: "toggle", default: false },
  {
    prop: "glow",
    label: "Glow colour",
    group: "Colour",
    control: "color-token",
    default: "accent",
    options: [
      { value: "accent", label: "Accent" },
      { value: "chart-1", label: "Chart 1" },
    ],
  },
];
const presets: EffectPreset[] = [
  { name: "lamp", label: "Lamp", values: {} },
  { name: "ember", label: "Ember", values: { reverse: true, glow: "chart-1" } },
];

function Lamp() {
  const state = usePlaygroundState({ controls, presets, themes });
  return (
    <AnimationPlayground
      title="Lamp"
      path="/effects/lamp"
      state={state}
      controls={controls}
      themes={themes}
      note="Reduced motion: it holds still."
      code={null}
    >
      <output data-testid="values">{JSON.stringify(state.applied)}</output>
      <output data-testid="written">
        {playgroundCode(
          { element: "Lamp", importFrom: "lamp" },
          controls,
          state.applied,
          state.base,
        )}
      </output>
    </AnimationPlayground>
  );
}

const preset = () => screen.getByRole("combobox", { name: "Preset" }).textContent;
const toggle = (name: string) => fireEvent.click(screen.getByRole("switch", { name }));
const written = () => screen.getByTestId("written").textContent?.split("\n").at(-1);

describe("US-MOT-48 presets and groups on the Props tab", () => {
  it('shows the first preset, "Custom" after a change, and the name again when it matches', () => {
    render(<Lamp />);
    expect(preset()).toBe("Lamp");
    expect(written()).toBe("<Lamp />");
    toggle("Boost");
    expect(preset()).toBe("Custom");
    expect(written()).toBe("<Lamp boost />");
    toggle("Boost");
    expect(preset()).toBe("Lamp");
  });

  it("opens the preset in the address, keeps what differs from it there, and Reset goes to the first", async () => {
    window.history.replaceState(null, "", "/effects/lamp?preset=ember&boost=true");
    render(<Lamp />);
    expect(preset()).toBe("Custom");
    expect(written()).toBe('<Lamp preset="ember" boost />');
    toggle("Boost");
    expect(preset()).toBe("Ember");
    await waitFor(() => expect(window.location.search).toBe("?preset=ember"));
    toggle("Reverse");
    await waitFor(() => expect(window.location.search).toBe("?preset=ember&reverse=false"));
    expect(written()).toBe('<Lamp preset="ember" reverse={false} />');
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(preset()).toBe("Lamp");
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("falls back to the first preset for an unknown name, and drops it from the address", async () => {
    window.history.replaceState(null, "", "/effects/lamp?preset=inferno&tab=x");
    render(<Lamp />);
    expect(preset()).toBe("Lamp");
    await waitFor(() => expect(window.location.search).toBe("?tab=x"));
  });

  it("puts the controls under their group headings, open beside the stage", () => {
    render(<Lamp />);
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["Movement", "Colour"]);
    expect(screen.getByRole("button", { name: "Movement" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(screen.getByRole("switch", { name: "Reverse" })).toBeTruthy();
  });

  it("shows the theme's colours with a Custom… button, and a custom colour from the address", () => {
    const { unmount } = render(<Lamp />);
    expect(screen.getAllByRole("radio", { name: /Accent|Chart 1/ })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Custom glow colour…" }).textContent).toBe("Custom…");
    unmount();
    window.history.replaceState(null, "", "/effects/lamp?glow=%23C2410C");
    render(<Lamp />);
    expect(written()).toBe('<Lamp glow="#c2410c" />');
    expect(screen.getByRole("button", { name: /Custom glow colour: #C2410C/ })).toBeTruthy();
    expect(preset()).toBe("Custom");
  });

  it("shows the reduced-motion line on the stage, and no frame rate, while Reduced motion is on", () => {
    window.history.replaceState(null, "", "/effects/lamp?stage-motion=reduced");
    render(<Lamp />);
    expect(screen.getByTestId("stage-reduced-line").textContent).toBe(
      "Reduced motion: it holds still.",
    );
    expect(screen.queryByTestId("frame-rate")).toBeNull();
  });

  it("hides the frame rate from screen readers", () => {
    render(<Lamp />);
    expect(screen.getByTestId("frame-rate").getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByTestId("stage-reduced-line")).toBeNull();
  });
});
