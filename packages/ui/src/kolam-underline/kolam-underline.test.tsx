import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { KolamUnderline } from ".";
import { circleOf, roomAround, underlineOf } from "./styles";

beforeEach(() => {
  // jsdom has no layout: a word 120 px wide and 40 px high.
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(120);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const word = () => screen.getByTestId("word");
const path = () => word().querySelector("path")?.getAttribute("d") ?? "";

describe("US-MOT-24 KolamUnderline", () => {
  it("draws one looping line in accent under the word over --duration-trace", () => {
    const played = recordAnimations();
    render(<KolamUnderline data-testid="word">yours</KolamUnderline>);
    act(() => observeScreen.show(word()));
    expect(word().querySelectorAll("path")).toHaveLength(1);
    expect(word().querySelector("svg")?.style.color).toBe("var(--accent)");
    const [line] = played.filter(({ node }) => node.matches("path"));
    expect(line?.options.duration).toBe(1200);
    expect(line?.frames.map(({ strokeDashoffset }) => strokeDashoffset)).toEqual([1, 0]);
  });

  it("loops a dot in every turn, from one end of the word to the other", () => {
    const { path, dots } = underlineOf(120, 40, 50);
    expect(path.match(/M/g)).toHaveLength(1);
    const across = dots.map(([x]) => x);
    expect(across).toEqual([...across].sort((a, b) => a - b));
    expect(across[0]).toBeGreaterThan(0);
    expect(across.at(-1)).toBeLessThan(120);
  });

  it("goes round the word with variant=circle, crossing itself round a dot at each end", () => {
    render(
      <KolamUnderline variant="circle" data-testid="word">
        yours
      </KolamUnderline>,
    );
    expect(path().match(/M/g)).toHaveLength(1);
    expect(word().className).toContain("mx-");
    const { dots } = circleOf(120, [-10, 40], 40);
    const [right, left] = dots;
    expect(right?.[0]).toBeGreaterThan(120);
    expect(left?.[0]).toBeLessThan(0);
  });

  it("keeps the circle off the word's letters and out of the lines above and below", () => {
    const size = 40;
    const base = 60;
    for (const height of [40, 48, 64]) {
      const [top, bottom] = roomAround(height, size, [0.72, 0.2], base);
      // The word's capitals and descenders are inside.
      expect(top).toBeLessThan(base - 0.72 * size);
      expect(bottom).toBeGreaterThan(base + 0.2 * size);
      // The next line's capitals and the last line's descenders are outside.
      expect(top).toBeGreaterThan(base - height + 0.2 * size);
      expect(bottom).toBeLessThan(base + height - 0.72 * size);
    }
  });

  it("is only decoration: the word is read alone", async () => {
    const { container } = render(
      <h2>
        Make it <KolamUnderline>yours</KolamUnderline>
      </h2>,
    );
    expect(screen.getByRole("heading", { name: "Make it yours" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("is already drawn under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<KolamUnderline data-testid="word">yours</KolamUnderline>);
    act(() => observeScreen.show(word()));
    expect(path()).not.toBe("");
    expect(word().querySelector("svg")?.style.opacity).toBe("");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <KolamUnderline data-testid="word">yours</KolamUnderline>
      </MotionConfig>,
    );
    expect(word().querySelector("svg")?.style.opacity).toBe("");
    expect(played).toHaveLength(0);
  });
});
