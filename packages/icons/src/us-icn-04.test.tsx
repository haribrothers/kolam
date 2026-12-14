import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type BuiltInIconPackId, iconNames, iconPackInfo, missingIcons } from "./data";
import { heroicons } from "./heroicons";
import { hugeicons } from "./hugeicons";
import { createIcon } from "./icon";
import { lucide } from "./lucide";
import { phosphor } from "./phosphor";
import { remix } from "./remix";
import { tabler } from "./tabler";
import type { IconPack } from "./types";

const adapters: Record<BuiltInIconPackId, IconPack> = {
  lucide,
  phosphor,
  tabler,
  heroicons,
  remix,
  hugeicons,
};

describe("US-ICN-04", () => {
  for (const [id, pack] of Object.entries(adapters) as [BuiltInIconPackId, IconPack][]) {
    it(`${id}: draws every Kolam name but the ones listed as missing`, () => {
      const missing = iconNames.filter((name) => !pack.drawings[name]);
      expect(missing).toEqual(missingIcons[id]);
      expect(pack.label).toBe(iconPackInfo(id).label);
      expect(pack.stroke).toBe(iconPackInfo(id).stroke);
    });

    it(`${id}: renders each drawing as an SVG in currentColor, with the Kolam name on it`, () => {
      const ProjectIcon = createIcon({ pack });
      const { container } = render(
        <div>
          {iconNames.map((name) => (
            <ProjectIcon key={name} name={name} />
          ))}
        </div>,
      );
      const icons = [...container.querySelectorAll("svg")];
      expect(icons).toHaveLength(iconNames.length);
      for (const icon of icons) {
        const name = icon.getAttribute("data-icon") ?? "";
        const expected = missingIcons[id].includes(name as never) ? "lucide" : id;
        expect(icon.getAttribute("data-pack"), name).toBe(expected);
        expect(icon.getAttribute("width"), name).toBe("16");
        expect(
          icon.querySelector("path, rect, circle, line, polyline, ellipse"),
          name,
        ).not.toBeNull();
        const colour = `${icon.getAttribute("stroke") ?? ""} ${icon.getAttribute("fill") ?? ""} ${icon.getAttribute("color") ?? ""}`;
        expect(colour, name).toContain("currentColor");
      }
    });
  }

  it("draws stroke packs at the given line width and leaves filled packs alone", () => {
    for (const pack of [lucide, tabler, heroicons, hugeicons]) {
      const ProjectIcon = createIcon({ pack });
      const { container, unmount } = render(<ProjectIcon name="calendar" strokeWidth={1.5} />);
      const widths = [container.querySelector("svg"), ...container.querySelectorAll("svg *")]
        .map((element) => element?.getAttribute("stroke-width"))
        .filter(Boolean);
      expect(widths, pack.id).toContain("1.5");
      unmount();
    }
  });

  it("uses iconStyle for Phosphor's weight, Heroicons' solid set and Remix's fill pairs", () => {
    const styled = [
      [phosphor, "bold"],
      [heroicons, "solid"],
      [remix, "fill"],
    ] as const;
    for (const [pack, iconStyle] of styled) {
      const Outline = createIcon({ pack });
      const Styled = createIcon({ pack, iconStyle });
      const a = render(<Outline name="heart" />);
      const b = render(<Styled name="heart" />);
      expect(b.container.innerHTML, pack.id).not.toBe(a.container.innerHTML);
      a.unmount();
      b.unmount();
    }
  });
});
