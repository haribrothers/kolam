import { MotionConfig } from "@kolamui/motion";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { IconToggle } from ".";

/** jsdom has no Web Animations: each `animate` call is recorded. */
function recordAnimations() {
  const calls: { part: string | null; keyframes: Keyframe[] }[] = [];
  const animate = vi.fn(function (this: Element, keyframes: Keyframe[]) {
    calls.push({ part: this.getAttribute("data-part"), keyframes });
    return { cancel() {}, finished: Promise.resolve() } as unknown as Animation;
  });
  Element.prototype.animate = animate as never;
  Element.prototype.getAnimations = (() => []) as never;
  return calls;
}

afterEach(() => {
  // biome-ignore lint/performance/noDelete: jsdom has none of its own to restore.
  delete (Element.prototype as Partial<Element>).animate;
});

describe("US-MOT-63 IconToggle", () => {
  it("is a toggle named by its label, and turns on by click with aria-pressed true", async () => {
    const onPressedChange = vi.fn();
    const { container } = render(<IconToggle onPressedChange={onPressedChange} />);
    const like = screen.getByRole("button", { name: "Like" });
    expect(like).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(like);
    expect(like).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Like" })).toBe(like);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("turns on with Enter and Space too", async () => {
    render(<IconToggle />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    const like = screen.getByRole("button", { name: "Like" });
    expect(like).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard(" ");
    expect(like).toHaveAttribute("aria-pressed", "false");
  });

  it("fills the outline icon in the accent with a pop and a ring of dots, hidden from readers", () => {
    const calls = recordAnimations();
    render(<IconToggle />);
    const like = screen.getByRole("button", { name: "Like" });
    expect(like.style.getPropertyValue("--k-fill")).toBe("var(--accent)");
    expect(like.querySelector("[aria-hidden=true]")).not.toBeNull();
    fireEvent.click(like);
    const pop = calls.find((call) => call.part === "filled");
    expect(pop?.keyframes[0]).toEqual({ transform: "scale(.35)" });
    expect(calls.filter((call) => call.part === "dot")).toHaveLength(8);
    expect(calls.some((call) => call.part === "halo")).toBe(true);
  });

  it("pops without dots when burst is off", () => {
    const calls = recordAnimations();
    render(<IconToggle burst={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Like" }));
    expect(calls.map((call) => call.part)).toEqual(["filled"]);
  });

  it("switches once per press however often the animation is cut short", () => {
    recordAnimations();
    const onPressedChange = vi.fn();
    render(<IconToggle onPressedChange={onPressedChange} />);
    const like = screen.getByRole("button", { name: "Like" });
    for (let press = 0; press < 5; press++) fireEvent.click(like);
    expect(onPressedChange).toHaveBeenCalledTimes(5);
    expect(like).toHaveAttribute("aria-pressed", "true");
  });

  it("takes bell, star and bookmark too", () => {
    render(
      <>
        <IconToggle icon="bell" label="Follow" />
        <IconToggle icon="star" label="Favourite" />
        <IconToggle icon="bookmark" label="Save" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Follow" })).toHaveAttribute(
      "data-icon-toggle",
      "bell",
    );
    expect(screen.getByRole("button", { name: "Favourite" })).toHaveAttribute(
      "data-icon-toggle",
      "star",
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "data-icon-toggle",
      "bookmark",
    );
  });

  it("changes at once with reduced motion", () => {
    const calls = recordAnimations();
    render(
      <MotionConfig reducedMotion="always">
        <IconToggle />
      </MotionConfig>,
    );
    const like = screen.getByRole("button", { name: "Like" });
    fireEvent.click(like);
    expect(like).toHaveAttribute("aria-pressed", "true");
    expect(calls).toEqual([]);
  });
});
