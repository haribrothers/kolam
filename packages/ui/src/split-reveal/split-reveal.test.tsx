import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { SplitReveal } from ".";

afterEach(() => observeScreen.reset());

const line = () => screen.getByRole("heading");
const inks = () => [...line().querySelectorAll("[data-ink]")];

describe("US-MOT-22 SplitReveal", () => {
  it("raises each word 12 px and fades it in, 40 ms after the one before", () => {
    const played = recordAnimations();
    render(<SplitReveal as="h2" text="Ship your design system" />);
    act(() => observeScreen.show(line()));
    expect(inks().map((ink) => ink.textContent)).toEqual(["Ship", "your", "design", "system"]);
    const rises = played.filter(({ frames }) => frames[0]?.transform === "translateY(12px)");
    expect(rises.map(({ node }) => node)).toEqual(inks());
    expect(rises.map(({ options }) => options.delay)).toEqual([0, 40, 80, 120]);
    const fades = played.filter(({ frames }) => frames[0]?.opacity === 0);
    expect(fades.map(({ options }) => options.delay)).toEqual([0, 40, 80, 120]);
  });

  it("splits by letter without parting a Tamil vowel sign from its consonant", () => {
    render(<SplitReveal as="h2" text="கோலம் A" by="letter" />);
    expect(inks().map((ink) => ink.textContent)).toEqual(["கோ", "ல", "ம்", "A"]);
  });

  it("keeps a word of joined letters whole when split by letter", () => {
    render(<SplitReveal as="h2" text="مرحبا" by="letter" />);
    expect(inks().map((ink) => ink.textContent)).toEqual(["مرحبا"]);
  });

  it("brings the words of one line in together with by=line", () => {
    const played = recordAnimations();
    render(<SplitReveal as="h2" text="Ship your design" by="line" />);
    act(() => observeScreen.show(line()));
    // Without layout every word is on the first line.
    expect(new Set(played.map(({ options }) => options.delay))).toEqual(new Set([0]));
  });

  it.each([
    ["blur", "filter", "blur(4px)"],
    ["fold", "transform", "perspective(600px) rotateX(-90deg)"],
  ] as const)("plays effect=%s from its own starting point", (effect, property, from) => {
    const played = recordAnimations();
    render(<SplitReveal as="h2" text="Ship it" effect={effect} />);
    act(() => observeScreen.show(line()));
    const starts = played.filter(({ frames }) => frames[0]?.[property] === from);
    expect(starts).toHaveLength(2);
  });

  it("sends two echoes in accent and chart-2 that fade out as they reach the text", () => {
    const played = recordAnimations();
    render(<SplitReveal as="h2" text="Ship" effect="echo" />);
    const echoes = [...line().querySelectorAll<HTMLElement>("[data-echo]")];
    expect(echoes.map((echo) => echo.getAttribute("style"))).toEqual([
      expect.stringContaining("var(--accent)"),
      expect.stringContaining("var(--chart-2"),
    ]);
    act(() => observeScreen.show(line()));
    for (const echo of echoes) {
      const own = played.filter(({ node }) => node === echo);
      expect(own.map(({ frames }) => frames.at(-1))).toEqual([
        { transform: "none" },
        { opacity: 0 },
      ]);
    }
  });

  it("waits for the viewport by default, plays once there, and plays at once with trigger=load", () => {
    const played = recordAnimations();
    const { unmount } = render(<SplitReveal as="h2" text="Ship it" />);
    expect(played).toHaveLength(0);
    act(() => observeScreen.show(line()));
    const first = played.length;
    expect(first).toBeGreaterThan(0);
    act(() => observeScreen.hide(line()));
    act(() => observeScreen.show(line()));
    expect(played).toHaveLength(first);
    unmount();
    render(<SplitReveal as="h2" text="Ship it" trigger="load" />);
    expect(played).toHaveLength(first * 2);
  });

  it("lets every letter past the 60th arrive together", () => {
    const played = recordAnimations();
    render(<SplitReveal as="h2" text={"a".repeat(70)} by="letter" trigger="load" />);
    const delays = played.map(({ options }) => Number(options.delay));
    expect(Math.max(...delays)).toBe(60 * 40);
  });

  it("is read once as plain text, with its pieces hidden", async () => {
    const { container } = render(<SplitReveal as="h2" text="Ship it" by="letter" />);
    expect(screen.getByRole("heading", { name: "Ship it" })).toBeInTheDocument();
    for (const ink of inks()) expect(ink.closest("[aria-hidden=true]")).not.toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows the final text with no movement or echo under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<SplitReveal as="h2" text="Ship it" effect="echo" />);
    act(() => observeScreen.show(line()));
    expect(line()).toHaveAttribute("data-still");
    expect(line()).not.toHaveAttribute("data-waiting");
    expect(line().querySelector("[data-echo]")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <SplitReveal as="h2" text="Ship it" trigger="load" />
      </MotionConfig>,
    );
    expect(line()).toHaveAttribute("data-still");
    expect(played).toHaveLength(0);
  });
});
