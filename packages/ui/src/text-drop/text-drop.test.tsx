import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextDrop } from ".";

afterEach(() => observeScreen.reset());

const item = () => screen.getByTestId("item");
const letters = () => [...item().querySelectorAll("[data-letter]")];
const falls = (played: ReturnType<typeof recordAnimations>) =>
  played.filter(({ frames }) => frames[0]?.transform);

describe("US-MOT-50 TextDrop", () => {
  it("drops its letters from above as it comes into view, all at rest within 1.2 s", () => {
    const played = recordAnimations();
    render(<TextDrop text="Launch day" bounce={0.8} data-testid="item" />);
    expect(played).toHaveLength(0);
    act(() => observeScreen.show(item()));
    expect(falls(played).map(({ node }) => node)).toEqual(letters());
    for (const { frames, options } of falls(played)) {
      expect(frames[0]?.transform).toMatch(/^translateY\(-[\d.]+em\)/);
      expect(frames.at(-1)?.transform).toBe("translateY(0) rotate(0deg)");
      expect(Number(options.delay) + Number(options.duration)).toBeLessThanOrEqual(1200);
    }
  });

  it("bounces higher with more bounce, and not at all with none", () => {
    const hops = (bounce: number) => {
      const played = recordAnimations();
      const { unmount } = render(
        <TextDrop text="Day" trigger="load" bounce={bounce} data-testid="item" />,
      );
      const [fall] = falls(played);
      unmount();
      return (fall?.frames ?? [])
        .slice(1, -1)
        .map(({ transform }) => -Number.parseFloat(String(transform).slice("translateY(".length)))
        .filter((height) => height > 0);
    };
    expect(hops(0)).toEqual([]);
    const [low = 0, high = 0] = [hops(0.35)[0], hops(0.7)[0]];
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
  });

  it("drops again on each click, and from the Drop again button, with trigger=click", () => {
    const played = recordAnimations();
    render(<TextDrop text="Day" trigger="click" data-testid="item" />);
    act(() => observeScreen.show(item()));
    expect(played).toHaveLength(0);
    fireEvent.click(letters()[0] as Element);
    expect(falls(played)).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Drop again" }));
    expect(falls(played)).toHaveLength(6);
  });

  it("has Drop again and Put back buttons with grab, and neither without", () => {
    const { rerender } = render(<TextDrop text="Day" data-testid="item" />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<TextDrop text="Day" grab data-testid="item" />);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Drop again",
      "Put back",
    ]);
  });

  it("is read once as plain text", async () => {
    const { container } = render(<TextDrop as="h2" text="Launch day" grab />);
    expect(screen.getByRole("heading", { name: "Launch day" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows its letters at rest with no buttons under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<TextDrop text="Day" trigger="load" grab data-testid="item" />);
    expect(item()).not.toHaveAttribute("data-waiting");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <TextDrop text="Day" trigger="load" data-testid="item" />
      </MotionConfig>,
    );
    expect(item()).toHaveAttribute("data-still");
    expect(played).toHaveLength(0);
  });
});
