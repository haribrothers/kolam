import { IconProvider } from "@kolamui/icons";
import { phosphor } from "@kolamui/icons/phosphor";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Icon } from ".";
import { IconDemo } from "./icon.demo";
import { IconStates } from "./icon.states";

const svg = (container: HTMLElement) => container.querySelector("svg") as SVGSVGElement;

describe("US-ICN-01 Icon, the core component", () => {
  it("draws a Kolam name with the project's pack, Lucide by default, in currentColor", () => {
    const { container } = render(<Icon name="calendar" />);
    expect(svg(container)).toHaveAttribute("data-icon", "calendar");
    expect(svg(container)).toHaveAttribute("data-pack", "lucide");
    expect(svg(container)).toHaveAttribute("stroke", "currentColor");
  });

  it("is 16 px by default, 14 with sm, 20 with lg and any number of px", () => {
    for (const [size, px] of [
      [undefined, "16"],
      ["sm", "14"],
      ["lg", "20"],
      [32, "32"],
    ] as const) {
      const { container, unmount } = render(<Icon name="calendar" size={size} />);
      expect(svg(container)).toHaveAttribute("width", px);
      unmount();
    }
  });

  it("is hidden without a label and an image named by its label with one", async () => {
    const { container, rerender, getByRole } = render(<Icon name="bell" />);
    expect(svg(container)).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon name="bell" label="Notifications" />);
    expect(getByRole("img", { name: "Notifications" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("redraws in the pack an IconProvider sets, with no change to the name", () => {
    const { container } = render(
      <IconProvider pack={phosphor}>
        <Icon name="heart" />
      </IconProvider>,
    );
    expect(svg(container)).toHaveAttribute("data-pack", "phosphor");
  });

  it("marks direction icons to mirror in right-to-left", () => {
    const { container } = render(
      <div dir="rtl">
        <Icon name="arrow-right" />
        <Icon name="calendar" />
      </div>,
    );
    const [arrow, calendar] = [...container.querySelectorAll("svg")];
    expect(arrow).toHaveAttribute("data-icon-mirror");
    expect(calendar).not.toHaveAttribute("data-icon-mirror");
  });

  it("renders its demo and every state on the sheet without accessibility problems", async () => {
    for (const Demo of [IconDemo, IconStates]) {
      const { container, unmount } = render(<Demo />);
      expect((await axe(container)).violations).toEqual([]);
      unmount();
    }
  });
});
