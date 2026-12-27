import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Motion, MotionConfig, type ReducedMotionSetting, useReducedMotion } from "./index";
import { motionPresets } from "./presets";

/** Makes the system ask for reduced motion, or not. */
function systemReduces(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

function Probe({ setting }: { setting?: ReducedMotionSetting }) {
  return <output data-testid="probe">{String(useReducedMotion(setting))}</output>;
}

const probe = () => screen.getByTestId("probe").textContent;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("US-MOT-03", () => {
  it("useReducedMotion follows the system setting", () => {
    systemReduces(true);
    const { unmount } = render(<Probe />);
    expect(probe()).toBe("true");
    unmount();
    systemReduces(false);
    render(<Probe />);
    expect(probe()).toBe("false");
  });

  it('MotionConfig reducedMotion="always" reduces motion inside it whatever the system says', () => {
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <Probe />
      </MotionConfig>,
    );
    expect(probe()).toBe("true");
  });

  it('MotionConfig reducedMotion="never" ignores the system setting inside it', () => {
    systemReduces(true);
    render(
      <MotionConfig reducedMotion="never">
        <Probe />
      </MotionConfig>,
    );
    expect(probe()).toBe("false");
  });

  it('"always" wins over "never", whichever is inside the other', () => {
    systemReduces(false);
    const { unmount } = render(
      <MotionConfig reducedMotion="never">
        <MotionConfig reducedMotion="always">
          <Probe />
        </MotionConfig>
      </MotionConfig>,
    );
    expect(probe()).toBe("true");
    unmount();
    render(
      <MotionConfig reducedMotion="always">
        <Probe setting="never" />
      </MotionConfig>,
    );
    expect(probe()).toBe("true");
  });

  it("useReducedMotion follows data-reduced-motion on the page, from the next render on", () => {
    systemReduces(false);
    const { rerender } = render(<Probe />);
    expect(probe()).toBe("false");
    const html = document.documentElement;
    try {
      html.setAttribute("data-reduced-motion", "always");
      rerender(<Probe />);
      expect(probe()).toBe("true");
      html.removeAttribute("data-reduced-motion");
      rerender(<Probe />);
      expect(probe()).toBe("false");
      // Without the attribute the system still decides.
      cleanup();
      systemReduces(true);
      render(<Probe />);
      expect(probe()).toBe("true");
    } finally {
      html.removeAttribute("data-reduced-motion");
    }
  });

  it("MotionConfig marks its contents with data-reduced-motion and takes no space", () => {
    render(
      <MotionConfig reducedMotion="always">
        <p>Inside</p>
      </MotionConfig>,
    );
    const marker = screen.getByText("Inside").parentElement as HTMLElement;
    expect(marker).toHaveAttribute("data-reduced-motion", "always");
    expect(marker.style.display).toBe("contents");
  });

  it("the reducedMotion prop marks the element itself; the default leaves it to the system", () => {
    render(
      <>
        <Motion preset="fade" reducedMotion="never" data-testid="never">
          A
        </Motion>
        <Motion preset="fade" data-testid="user">
          B
        </Motion>
      </>,
    );
    expect(screen.getByTestId("never")).toHaveAttribute("data-reduced-motion", "never");
    expect(screen.getByTestId("user")).not.toHaveAttribute("data-reduced-motion");
  });

  it("every preset has a reduced form: a fade, a loop's final frame, nothing, or a colour change", () => {
    for (const [name, info] of Object.entries(motionPresets)) {
      expect(["fade", "final-frame", "nothing", "colour"], name).toContain(info.reduced);
    }
    expect(motionPresets.shimmer.reduced).toBe("final-frame");
    expect(motionPresets["pulse-ring"].reduced).toBe("final-frame");
    // shake and wiggle only move an element already on screen, so they play nothing.
    expect(motionPresets.shake.reduced).toBe("nothing");
    expect(motionPresets.wiggle.reduced).toBe("nothing");
    expect(motionPresets.highlight.reduced).toBe("colour");
  });
});
