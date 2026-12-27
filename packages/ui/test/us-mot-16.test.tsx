import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accordionStyles } from "../src/accordion/styles";
import { Button } from "../src/button";
import { Checkbox } from "../src/checkbox";
import { collapsibleStyles } from "../src/collapsible/styles";
import { dialogStyles } from "../src/dialog/styles";
import { InputOtp } from "../src/input-otp";
import { popoverStyles } from "../src/popover/styles";
import { segmentedControlStyles } from "../src/segmented-control/styles";
import { sheetStyles } from "../src/sheet/styles";
import { switchStyles } from "../src/switch/styles";
import { Toggle } from "../src/toggle";
import { dialogEnter, overlayEnter, pressScale } from "../system/motion";

// Motion moments are read from tokens: each component's classes name its moment token with the
// token's default as a fallback, so the defaults render as before, a project's value on :root
// changes every instance and a value on one element changes only that one. With reduced motion
// the movement and scale classes don't apply.

afterEach(() => vi.restoreAllMocks());

describe("US-MOT-16 motion moments in the components", () => {
  it("dialog and alert dialog enter from --dialog-enter-scale and --dialog-enter-y, motion-safe only", () => {
    const popup = dialogStyles().popup();
    expect(popup).toContain("motion-safe:starting:[scale:var(--dialog-enter-scale,0.98)]");
    expect(popup).toContain(
      "motion-safe:starting:[transform:translateY(var(--dialog-enter-y,0px))]",
    );
    expect(popup).toContain("motion-reduce:duration-(--duration-fast)");
    expect(dialogEnter).not.toMatch(/(^|\s)(starting|data-starting-style):\[scale/);
  });

  it("overlays grow from --overlay-enter-scale and slide --overlay-enter-y from their side", () => {
    const content = popoverStyles().popup();
    expect(content).toContain("motion-safe:starting:[scale:var(--overlay-enter-scale,0.94)]");
    expect(content).toContain(
      "motion-safe:data-[side=bottom]:starting:[translate:0_calc(-1*var(--overlay-enter-y,4px))]",
    );
    expect(overlayEnter).not.toMatch(/(^|\s)starting:\[(scale|translate)/);
  });

  it("sheets travel --sheet-enter-distance from their edge", () => {
    expect(sheetStyles({ side: "right" }).popup()).toContain(
      "translate-x-[var(--sheet-enter-distance,100%)]",
    );
    expect(sheetStyles({ side: "left" }).popup()).toContain(
      "-translate-x-[var(--sheet-enter-distance,100%)]",
    );
  });

  it("accordion and collapsible expand over --expand-duration; reduced motion fades", () => {
    for (const panel of [accordionStyles().panel(), collapsibleStyles().panel()]) {
      expect(panel).toContain("duration-[var(--expand-duration,var(--duration-base))]");
      expect(panel).toContain("motion-reduce:transition-opacity");
    }
  });

  it("the switch thumb and segmented highlight move over the indicator tokens", () => {
    const thumb = switchStyles().thumb();
    expect(thumb).toContain("duration-[var(--indicator-duration,var(--duration-base))]");
    expect(thumb).toContain("ease-[var(--indicator-ease,var(--ease-standard))]");
    expect(thumb).toContain(
      "motion-safe:group-active/switch:[scale:var(--switch-thumb-stretch,1)_1]",
    );
    // The highlight's edges each take a share of --indicator-duration and move with --indicator-ease.
    const highlight = segmentedControlStyles().indicator();
    expect(highlight).toContain(
      "var(--indicator-start-time,var(--indicator-duration,var(--duration-base)))",
    );
    expect(highlight).toContain(
      "var(--indicator-ease-now,var(--indicator-ease,var(--ease-standard)))",
    );
  });

  it("buttons and toggles press to --press-scale, and one instance can set its own", () => {
    render(
      <>
        <Button style={{ "--press-scale": "0.9" } as React.CSSProperties}>Save</Button>
        <Toggle aria-label="Bold">B</Toggle>
      </>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.className).toContain(pressScale);
    expect(button.style.getPropertyValue("--press-scale")).toBe("0.9");
    expect(screen.getByRole("button", { name: "Bold" }).className).toContain(pressScale);
  });

  it("the checkbox tick draws over --check-draw-duration", () => {
    render(<Checkbox label="Weekly digest" defaultChecked />);
    const svg = document.querySelector("svg[data-icon=check]");
    expect(svg?.querySelector("path")).not.toBeNull();
    expect(svg?.getAttribute("class")).toContain("[&_path]:[stroke-dasharray:25]");
    expect(svg?.getAttribute("class")).toContain(
      "[&_path]:duration-[var(--check-draw-duration,var(--duration-fast))]",
    );
  });

  describe("InputOtp grows each typed character from --otp-enter-scale", () => {
    /** Types one digit with the given --otp-enter-scale and returns the slot animations. */
    async function typeWith(scale: string, reduced = false) {
      const animate = vi.fn();
      Object.defineProperty(HTMLElement.prototype, "animate", {
        value: animate,
        configurable: true,
        writable: true,
      });
      const real = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
        const style = real(element);
        return new Proxy(style, {
          get(target, key) {
            if (key === "getPropertyValue") {
              return (name: string) =>
                ({
                  "--otp-enter-scale": scale,
                  "--duration-fast": "120ms",
                  "--ease-enter": "cubic-bezier(0, 0, .2, 1)",
                })[name] ?? target.getPropertyValue(name);
            }
            if (key === "fontSize") return "16px";
            const value = Reflect.get(target, key);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      });
      render(
        <div data-reduced-motion={reduced ? "always" : undefined}>
          <InputOtp aria-label="Code" length={4} />
        </div>,
      );
      await userEvent.click(screen.getAllByRole("textbox")[0] as HTMLElement);
      animate.mockClear();
      await userEvent.keyboard("4");
      return animate.mock.calls;
    }

    it("does nothing at the default scale of 1", async () => {
      expect(await typeWith("1")).toEqual([]);
    });

    it("grows the new character from 0.8 over --duration-fast", async () => {
      const calls = await typeWith("0.8");
      expect(calls).toHaveLength(1);
      expect(calls[0]?.[0]).toEqual([{ fontSize: "calc(16px * 0.8)" }, { fontSize: "16px" }]);
      expect(calls[0]?.[1]).toMatchObject({ duration: 120 });
    });

    it("fades the character in with reduced motion", async () => {
      const calls = await typeWith("0.8", true);
      expect(calls).toHaveLength(1);
      expect(Object.keys(calls[0]?.[0][0] ?? {})).toEqual(["color"]);
    });
  });
});
