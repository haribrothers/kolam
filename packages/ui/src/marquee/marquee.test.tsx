import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Marquee } from ".";

afterEach(() => observeScreen.reset());

function Logos(props: Partial<Parameters<typeof Marquee>[0]>) {
  return (
    <Marquee label="Customers" data-testid="marquee" {...props}>
      <span>Acme</span>
      <a href="/globex">Globex</a>
      <span>Initech</span>
    </Marquee>
  );
}

const tracks = () => [...screen.getByTestId("marquee").querySelectorAll(":scope > div")];

describe("US-MOT-09 Marquee", () => {
  it("is a named group that Tab reaches, and reads its items once", async () => {
    const { container } = render(<Logos />);
    const group = screen.getByRole("group", { name: "Customers" });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(screen.getAllByText("Acme")).toHaveLength(2);
    // The copy that closes the loop is hidden from screen readers and can't take focus.
    expect(tracks()[1]).toHaveAttribute("aria-hidden", "true");
    expect(tracks()[1]).toHaveAttribute("inert");
    expect(screen.getAllByRole("link", { name: "Globex" })).toHaveLength(1);
    await userEvent.tab();
    expect(group).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Globex" })).toHaveFocus();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("pauses under the pointer and while focus is inside", () => {
    render(<Logos />);
    const classes = tracks()[0]?.className ?? "";
    expect(classes).toContain("group-hover/marquee:[animation-play-state:paused]");
    expect(classes).toContain("group-focus-within/marquee:[animation-play-state:paused]");
    expect(screen.getByTestId("marquee").className).toMatch(/group\/marquee/);
  });

  it("takes longer with more items and a slower speed", () => {
    const { rerender } = render(<Logos />);
    const duration = () =>
      screen.getByTestId("marquee").style.getPropertyValue("--k-marquee-duration");
    expect(duration()).toBe("calc(var(--duration-loop) * 3)");
    rerender(<Logos speed="slow" />);
    expect(duration()).toBe("calc(var(--duration-loop) * 4.5)");
    rerender(<Logos speed="fast" reverse />);
    expect(duration()).toBe("calc(var(--duration-loop) * 1.5)");
    expect(tracks()[0]?.className).toContain("[animation-direction:reverse]");
  });

  it("spaces its items by gap, the same after the last so the loop never jumps", () => {
    const { rerender } = render(<Logos />);
    const classes = () => tracks().map((track) => track.className);
    for (const track of classes()) expect(track).toContain("gap-(--space-8) pe-(--space-8)");
    rerender(<Logos gap="sm" />);
    for (const track of classes()) expect(track).toContain("gap-(--space-4) pe-(--space-4)");
    rerender(<Logos gap="lg" />);
    for (const track of classes()) expect(track).toContain("gap-(--space-12) pe-(--space-12)");
  });

  it("fades its items out at both edges with fadeEdges", () => {
    const { rerender } = render(<Logos />);
    expect(screen.getByTestId("marquee").className).not.toContain("mask-image");
    rerender(<Logos fadeEdges />);
    expect(screen.getByTestId("marquee").className).toContain(
      "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
    );
  });

  it("stops off screen and in a hidden tab", () => {
    render(<Logos />);
    const marquee = screen.getByTestId("marquee");
    expect(marquee).toHaveAttribute("data-paused");
    act(() => observeScreen.show(marquee));
    expect(marquee).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(marquee).toHaveAttribute("data-paused");
    act(() => observeScreen.showTab());
    act(() => observeScreen.hide(marquee));
    expect(marquee).toHaveAttribute("data-paused");
  });

  it("stops on its still frame with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<Logos />);
    expect(screen.getByTestId("marquee")).toHaveAttribute("data-still");
    expect(tracks()[0]?.className).toContain("group-data-still/marquee:animate-none");
    expect(tracks()[0]?.className).toContain("motion-reduce:animate-none");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <Logos />
      </MotionConfig>,
    );
    expect(screen.getByTestId("marquee")).toHaveAttribute("data-still");
  });
});
