import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeScroll } from "../../test/scroll";
import { ScrollProgress, type ScrollProgressProps } from ".";
import { scrollProgressPresets } from "./presets";

let scroll: ReturnType<typeof fakeScroll>;
beforeEach(() => {
  scroll = fakeScroll();
});
afterEach(() => {
  scroll.reset();
  observeScreen.reset();
});

const bar = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-slot=scroll-progress]") as HTMLElement;
const fill = () => scroll.playing()[0];

describe("US-MOT-35 ScrollProgress", () => {
  it("is a 3 px line in the accent colour along the top", () => {
    const { container } = render(<ScrollProgress />);
    expect(bar(container).style.height).toBe("3px");
    expect(bar(container).className).toMatch(/\btop-0\b.*\bfixed\b/);
    expect(fill()?.node.style.background).toBe("var(--accent)");
  });

  it("grows with the page's scroll position", () => {
    render(<ScrollProgress />);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(2600);
    document.documentElement.scrollTop = 500;
    fireEvent.scroll(window);
    expect(fill()?.currentTime).toBe(250);
    expect(fill()?.frames.map(({ transform }) => transform)).toEqual([
      "translateX(var(--line-from))",
      "none",
    ]);
    document.documentElement.scrollTop = 0;
  });

  it("follows the box target names", () => {
    function Article() {
      const box = useRef<HTMLDivElement>(null);
      return (
        <div>
          <ScrollProgress target={box} />
          <div ref={box}>Long read</div>
        </div>
      );
    }
    const { container } = render(<Article />);
    const box = screen.getByText("Long read");
    vi.spyOn(box, "scrollHeight", "get").mockReturnValue(1600);
    box.scrollTop = 750;
    fireEvent.scroll(box);
    expect(fill()?.currentTime).toBe(750);
    expect(bar(container).className).toContain("absolute");
  });

  it("goes along the bottom, as thick and in the colours asked for", () => {
    const { container } = render(
      <ScrollProgress position="bottom" thickness={8} color="#c2410c" track />,
    );
    expect(bar(container).className).toContain("bottom-0");
    expect(bar(container).style.height).toBe("8px");
    expect(fill()?.node.style.background).toBe("rgb(194, 65, 12)");
    expect(fill()?.node.parentElement?.style.background).toBe("var(--border)");
  });

  it("lights each pulli dot as the line reaches it", () => {
    render(<ScrollProgress marks={4} />);
    const lit = scroll.playing().slice(1);
    expect(lit.map(({ frames }) => frames[2]?.offset)).toEqual([0.125, 0.375, 0.625, 0.875]);
  });

  it("is hidden from screen readers", () => {
    const { container } = render(<ScrollProgress />);
    expect(bar(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("still follows the scroll under reduced motion", () => {
    systemReduces(true);
    render(<ScrollProgress />);
    expect(scroll.playing()).toHaveLength(1);
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(scrollProgressPresets).map((preset) => {
      const { container, unmount } = render(
        <ScrollProgress preset={preset as ScrollProgressProps["preset"]} />,
      );
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container } = render(<ScrollProgress />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
