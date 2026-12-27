import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { ScrollTextReveal } from ".";

afterEach(() => observeScreen.reset());

const text = () => screen.getByTestId("text");
const words = () => [...text().querySelectorAll<HTMLElement>("[data-read-word]")];
const from = (word: HTMLElement) => Number(word.style.getPropertyValue("--k-a"));

describe("US-MOT-22 ScrollTextReveal", () => {
  it("gives its words their turns in reading order, through any markup", () => {
    render(
      <ScrollTextReveal data-testid="text">
        Draw <strong>one line</strong> today
      </ScrollTextReveal>,
    );
    expect(words().map((word) => word.textContent)).toEqual(["Draw", "one", "line", "today"]);
    expect(text().querySelector("strong [data-read-word]")).not.toBeNull();
    const turns = words().map(from);
    expect(turns).toEqual([...turns].sort((a, b) => a - b));
  });

  it("starts each word at faint-foreground, and rises 6 px only with effect=rise", () => {
    const { rerender } = render(<ScrollTextReveal data-testid="text">One line</ScrollTextReveal>);
    const css = document.querySelector("style[data-href*=scroll-text-reveal]")?.textContent;
    expect(css).toContain("from{color:var(--faint-foreground)");
    expect(text().style.getPropertyValue("--k-lift")).toBe("0px");
    rerender(
      <ScrollTextReveal data-testid="text" effect="rise">
        One line
      </ScrollTextReveal>,
    );
    expect(text().style.getPropertyValue("--k-lift")).toBe("6px");
  });

  it("sharpens each word from the blur it is given, up to 8 px", () => {
    const { rerender } = render(
      <ScrollTextReveal data-testid="text" blur={4}>
        One line
      </ScrollTextReveal>,
    );
    expect(text().style.getPropertyValue("--k-name")).toBe("kolam-read-blur");
    expect(text().style.getPropertyValue("--k-blur")).toBe("4px");
    rerender(
      <ScrollTextReveal data-testid="text" blur={40}>
        One line
      </ScrollTextReveal>,
    );
    expect(text().style.getPropertyValue("--k-blur")).toBe("8px");
  });

  it("is read once as plain text", async () => {
    const { container } = render(
      <ScrollTextReveal as="h2">
        Draw <em>one</em> line
      </ScrollTextReveal>,
    );
    expect(screen.getByRole("heading", { name: "Draw one line" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("leaves every word bright under reduced motion", () => {
    systemReduces(true);
    const { unmount } = render(<ScrollTextReveal data-testid="text">One line</ScrollTextReveal>);
    act(() => observeScreen.show(text()));
    expect(text()).toHaveAttribute("data-still");
    expect(text()).not.toHaveAttribute("data-live");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <ScrollTextReveal data-testid="text">One line</ScrollTextReveal>
      </MotionConfig>,
    );
    expect(text()).not.toHaveAttribute("data-live");
  });
});
