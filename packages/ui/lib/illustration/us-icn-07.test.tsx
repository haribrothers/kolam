import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Illustration, illustrationNames } from "./illustration";

describe("US-ICN-07 Illustration", () => {
  it("has the six spot illustrations", () => {
    expect(illustrationNames).toEqual([
      "empty-inbox",
      "no-results",
      "success",
      "not-found",
      "offline",
      "welcome",
    ]);
  });

  it.each(illustrationNames)("draws %s from theme tokens, never a fixed colour", (name) => {
    const { container } = render(<Illustration name={name} />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg).toHaveAttribute("data-slot", "illustration");
    expect(svg).toHaveAttribute("data-name", name);
    expect(svg).toHaveAttribute("viewBox", "0 0 160 160");
    expect(svg.querySelector("[data-part=lines]")).toHaveClass("text-foreground");
    expect(svg.querySelector("[data-part=accent]")).toHaveClass("text-accent");
    expect(svg.querySelector("[data-part=pulli]")).toHaveClass("text-faint-foreground");
    expect(svg.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i);
    for (const element of [svg, ...svg.querySelectorAll("[fill],[stroke]")]) {
      for (const attribute of ["fill", "stroke"]) {
        const value = element.getAttribute(attribute);
        if (value !== null) expect(["currentColor", "none"]).toContain(value);
      }
    }
  });

  it("keeps lines 2 px at 160 px and scales with size", () => {
    const { container } = render(<Illustration name="success" size={120} />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg).toHaveAttribute("width", "120");
    expect(svg).toHaveAttribute("height", "120");
    expect(svg).toHaveAttribute("stroke-width", "2");
  });

  it("is hidden decoration without a title, and an image named by its title with one", async () => {
    const { container, rerender } = render(<Illustration name="offline" />);
    const svg = () => container.querySelector("svg") as SVGSVGElement;
    expect(svg()).toHaveAttribute("aria-hidden", "true");
    expect(svg()).not.toHaveAttribute("role");
    rerender(<Illustration name="offline" title="You're offline" />);
    expect(svg()).toHaveAttribute("role", "img");
    expect(svg()).toHaveAttribute("aria-label", "You're offline");
    expect(svg().querySelector("title")?.textContent).toBe("You're offline");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("is drawn in code, with no image files", () => {
    const source = readFileSync(path.join(__dirname, "illustration.tsx"), "utf8");
    expect(source).not.toMatch(/<image|href=|\.png|\.jpe?g|\.webp/);
  });
});
