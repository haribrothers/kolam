import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { directionalIcons, iconNames } from "./data";
import { Calendar, Icon, IconProvider } from "./index";
import { lucide } from "./lucide";

const svg = (container: HTMLElement) => container.querySelector("svg") as SVGSVGElement;

describe("US-ICN-01", () => {
  it('draws Lucide\'s calendar as an inline SVG in currentColor for <Icon name="calendar" />', () => {
    const { container } = render(<Icon name="calendar" />);
    const icon = svg(container);
    expect(icon.getAttribute("data-icon")).toBe("calendar");
    expect(icon.getAttribute("data-pack")).toBe("lucide");
    expect(icon.getAttribute("stroke")).toBe("currentColor");
    expect(icon.classList.contains("lucide-calendar")).toBe(true);
  });

  it("is 16 px by default, 14 px with size sm and 20 px with size lg", () => {
    const sizes = [
      [undefined, "16"],
      ["sm", "14"],
      ["md", "16"],
      ["lg", "20"],
    ] as const;
    for (const [size, px] of sizes) {
      const { container, unmount } = render(<Icon name="calendar" size={size} />);
      expect(svg(container).getAttribute("width")).toBe(px);
      expect(svg(container).getAttribute("height")).toBe(px);
      unmount();
    }
  });

  it("is hidden from assistive tech without a label", () => {
    const { container } = render(<Icon name="calendar" />);
    expect(svg(container).getAttribute("aria-hidden")).toBe("true");
    expect(svg(container).hasAttribute("role")).toBe(false);
  });

  it('is an image named by its label with label="Calendar"', () => {
    const { getByRole } = render(<Icon name="calendar" label="Calendar" />);
    const icon = getByRole("img", { name: "Calendar" });
    expect(icon.hasAttribute("aria-hidden")).toBe(false);
  });

  it("rejects a name outside the Kolam name map at compile time", () => {
    // @ts-expect-error: "kalendar" isn't a Kolam icon name.
    const element = <Icon name="kalendar" />;
    expect(element).toBeTruthy();
  });

  it("marks direction icons to be mirrored in right-to-left text, and no others", () => {
    const { container } = render(
      <div dir="rtl">
        <Icon name="arrow-right" />
        <Icon name="chevron-left" />
        <Icon name="calendar" />
      </div>,
    );
    const icons = [...container.querySelectorAll("svg")];
    expect(icons.map((icon) => icon.hasAttribute("data-icon-mirror"))).toEqual([true, true, false]);
    expect(directionalIcons.has("arrow-right")).toBe(true);
    expect(directionalIcons.has("calendar")).toBe(false);
    // The rule that turns them round lives in the head once, keyed on the text direction.
    const rules = [...document.head.querySelectorAll("style")].map((s) => s.textContent).join("");
    expect(rules).toContain("[data-icon-mirror]:dir(rtl){transform:scaleX(-1)}");
  });

  it("has a Lucide drawing for every Kolam name", () => {
    for (const name of iconNames) expect(lucide.drawings[name], name).toBeDefined();
  });

  it("exports each name in PascalCase, drawn by the pack an IconProvider sets", () => {
    const { container } = render(
      <>
        <Calendar />
        <IconProvider pack={lucide}>
          <Calendar size="lg" />
        </IconProvider>
      </>,
    );
    const [plain, provided] = [...container.querySelectorAll("svg")];
    expect(plain?.getAttribute("data-icon")).toBe("calendar");
    expect(provided?.getAttribute("width")).toBe("20");
  });
});
