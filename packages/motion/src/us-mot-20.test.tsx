import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Motion, MotionList, motionPresets } from "./index";

describe("US-MOT-20", () => {
  it("lists slide-in, reveal, flip-in and tilt-in as Enter presets and highlight and wiggle as Attention", () => {
    for (const name of ["slide-in", "reveal", "flip-in", "tilt-in"] as const) {
      expect(motionPresets[name], name).toMatchObject({ group: "enter", engine: "css" });
    }
    for (const name of ["highlight", "wiggle"] as const) {
      expect(motionPresets[name], name).toMatchObject({ group: "attention", engine: "css" });
    }
    // slide-in-right keeps its name, for sheets.
    expect(motionPresets["slide-in-right"].group).toBe("enter");
  });

  it("marks flip, flip-in and tilt-in as the 3D presets", () => {
    const depth = Object.entries(motionPresets)
      .filter(([, info]) => "depth" in info && info.depth)
      .map(([name]) => name);
    expect(depth.sort()).toEqual(["flip", "flip-in", "tilt-in"]);
  });

  it("gives highlight its colour flash and wiggle nothing with reduced motion; the others fade", () => {
    expect(motionPresets.highlight.reduced).toBe("colour");
    expect(motionPresets.wiggle.reduced).toBe("nothing");
    for (const name of ["slide-in", "reveal", "flip-in", "tilt-in"] as const) {
      expect(motionPresets[name].reduced, name).toBe("fade");
    }
  });

  it("puts the side slide-in enters from on the element or the list", () => {
    render(
      <>
        <Motion preset="slide-in" from="bottom" data-testid="card">
          Card
        </Motion>
        <MotionList preset="slide-in" from="inline-end" data-testid="list">
          <p>Row</p>
        </MotionList>
        <Motion preset="slide-in" data-testid="default">
          Card
        </Motion>
      </>,
    );
    expect(screen.getByTestId("card")).toHaveAttribute("data-motion-from", "bottom");
    expect(screen.getByTestId("list")).toHaveAttribute("data-motion-from", "inline-end");
    // inline-start is the default, set in the CSS.
    expect(screen.getByTestId("default")).not.toHaveAttribute("data-motion-from");
  });

  it("highlights a table row in place", async () => {
    const { container } = render(
      <table>
        <tbody>
          <Motion as="tr" preset="highlight">
            <td>Revenue</td>
            <td>4,20,000</td>
          </Motion>
        </tbody>
      </table>,
    );
    const row = screen.getByRole("row");
    expect(row).toHaveAttribute("data-motion", "highlight");
    expect((await axe(container)).violations).toEqual([]);
  });
});
