import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import type { SVGProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { EmptyState } from "../empty-state";
import { Illustration, illustrationNames, resetIllustrationWarnings } from "./illustration";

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

  it("sits above the empty state's title at 120 px", () => {
    const { container } = render(
      <EmptyState art={<Illustration name="no-results" />} title="No results" />,
    );
    const art = container.querySelector("[data-slot=empty-state-art]") as HTMLElement;
    expect(art.firstElementChild).toHaveAttribute("data-slot", "illustration");
    expect(art.className).toContain("[&>[data-slot=illustration]]:size-30");
  });
});

function RocketArt(props: SVGProps<SVGSVGElement>) {
  const { children, ...rest } = props;
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: Illustration passes the title in as children, or hides it.
    <svg viewBox="0 0 48 48" {...rest}>
      {children}
      <circle cx="24" cy="24" r="20" />
    </svg>
  );
}

describe("US-ICN-11 your own illustrations", () => {
  afterEach(() => {
    resetIllustrationWarnings();
    vi.restoreAllMocks();
  });

  it("shows an SVG component at the built-in sizes, named by its title or hidden without one", async () => {
    const { container, rerender } = render(<Illustration src={RocketArt} title="Launch ready" />);
    const svg = () => container.querySelector("svg") as SVGSVGElement;
    expect(svg()).toHaveAttribute("data-slot", "illustration");
    expect(svg()).toHaveAttribute("width", "160");
    expect(svg()).toHaveAttribute("role", "img");
    expect(svg()).toHaveAttribute("aria-label", "Launch ready");
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Illustration src={RocketArt} size={120} />);
    expect(svg()).toHaveAttribute("width", "120");
    expect(svg()).toHaveAttribute("aria-hidden", "true");
    expect(svg()).not.toHaveAttribute("role");
  });

  it("shows an image URL as an image that keeps its colours", async () => {
    const { container, rerender } = render(
      <Illustration src="/art/rocket.svg" title="Launch ready" />,
    );
    const img = () => container.querySelector("img") as HTMLImageElement;
    expect(img()).toHaveAttribute("data-slot", "illustration");
    expect(img()).toHaveAttribute("alt", "Launch ready");
    expect(img()).toHaveAttribute("width", "160");
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Illustration src="/art/rocket.svg" />);
    expect(img()).toHaveAttribute("alt", "");
    expect(img()).toHaveAttribute("aria-hidden", "true");
  });

  it("draws nothing for a name no drawing has, and warns once in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, rerender } = render(<Illustration name="brand/rocket" />);
    expect(container.firstChild).toBeNull();
    rerender(<Illustration name="brand/rocket" size={120} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"brand/rocket"');
  });

  it("has a line kolam illustrations add-pack rewrites to add the project's packs", () => {
    const source = readFileSync(path.join(__dirname, "illustration.tsx"), "utf8");
    expect(source).toMatch(
      /^const illustrationPacks: Readonly<Record<string, IllustrationPack>> = \{\};$/m,
    );
  });
});
