import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { missingIcons } from "./data";
import { heroicons } from "./heroicons";
import { createCustomPack, createIcon, Icon, IconProvider, resetIconWarnings } from "./index";
import { phosphor } from "./phosphor";
import { tabler } from "./tabler";
import type { DrawingProps } from "./types";

const svg = (container: HTMLElement) => container.querySelector("svg") as SVGSVGElement;

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetIconWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("US-ICN-05", () => {
  it("draws a name the pack lacks with Lucide, for that one icon only", () => {
    expect(missingIcons.heroicons).toContain("git-branch");
    const { container } = render(
      <IconProvider pack={heroicons}>
        <Icon name="git-branch" />
        <Icon name="calendar" />
      </IconProvider>,
    );
    const [missing, present] = [...container.querySelectorAll("svg")];
    expect(missing?.getAttribute("data-pack")).toBe("lucide");
    expect(missing?.classList.contains("lucide-git-branch")).toBe(true);
    expect(present?.getAttribute("data-pack")).toBe("heroicons");
  });

  it("warns once per missing name in development, not on every render", () => {
    const { rerender } = render(
      <IconProvider pack={heroicons}>
        <Icon name="git-branch" />
        <Icon name="git-branch" />
      </IconProvider>,
    );
    rerender(
      <IconProvider pack={heroicons}>
        <Icon name="git-branch" size="lg" />
        <Icon name="loader" />
      </IconProvider>,
    );
    const messages: string[] = warn.mock.calls.map((call: unknown[]) => String(call[0]));
    expect(messages.filter((m) => m.includes('"git-branch"'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('"loader"'))).toHaveLength(1);
    expect(messages[0]).toContain(`"git-branch" isn't in Heroicons. Using Lucide for it.`);
  });

  it('draws the pack\'s star for sparkles with "iconMap": { "sparkles": "star" }', () => {
    const ProjectIcon = createIcon({ pack: tabler, map: { sparkles: "star" } });
    const { container } = render(<ProjectIcon name="sparkles" />);
    expect(svg(container).getAttribute("data-pack")).toBe("tabler");
    expect(svg(container).getAttribute("data-icon")).toBe("sparkles");
    expect(svg(container).classList.contains("tabler-icon-star")).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it("falls back to Lucide for the original name when the map's target is missing too", () => {
    const ProjectIcon = createIcon({ pack: heroicons, map: { sparkles: "loader" } });
    const { container } = render(<ProjectIcon name="sparkles" />);
    expect(svg(container).getAttribute("data-pack")).toBe("lucide");
    expect(svg(container).classList.contains("lucide-sparkles")).toBe(true);
  });

  it("lets an IconProvider preview another pack over the project's own", () => {
    const ProjectIcon = createIcon({ pack: tabler });
    const { container } = render(
      <IconProvider pack={phosphor}>
        <ProjectIcon name="calendar" />
      </IconProvider>,
    );
    expect(svg(container).getAttribute("data-pack")).toBe("phosphor");
  });
});

function Rocket({ size, strokeWidth: _, iconStyle: __, ...props }: DrawingProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" data-brand="rocket" {...props} />;
}

describe("US-ICN-06", () => {
  it("draws the custom pack's icons, and its fallback pack's drawing for names it lacks", () => {
    const brand = createCustomPack("brand", { "rocket-launch": Rocket, calendar: Rocket }, tabler);
    const ProjectIcon = createIcon({ pack: brand });
    const { container } = render(
      <>
        {/* @ts-expect-error: rocket-launch is a name the generated pack declares. */}
        <ProjectIcon name="rocket-launch" />
        <ProjectIcon name="calendar" />
        <ProjectIcon name="bell" />
      </>,
    );
    const [rocket, calendar, bell] = [...container.querySelectorAll("svg")];
    expect(rocket?.getAttribute("data-brand")).toBe("rocket");
    expect(rocket?.getAttribute("data-pack")).toBe("brand");
    expect(calendar?.getAttribute("data-pack")).toBe("brand");
    expect(bell?.getAttribute("data-pack")).toBe("tabler");
    expect(warn).not.toHaveBeenCalled();
  });

  it("falls back to Lucide when neither the custom pack nor its fallback has the name", () => {
    const brand = createCustomPack("brand", {}, heroicons);
    const ProjectIcon = createIcon({ pack: brand });
    const { container } = render(<ProjectIcon name="git-branch" />);
    expect(svg(container).getAttribute("data-pack")).toBe("lucide");
    expect(String(warn.mock.calls[0]?.[0])).toContain(`"git-branch" isn't in brand.`);
  });
});
