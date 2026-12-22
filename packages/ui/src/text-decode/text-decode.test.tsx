import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextDecode } from ".";
import { type TextDecodeLook, type TextDecodeProps, textDecodeDefaults } from "./styles";
import { glyphsFor, letterDelays } from "./text-decode.engine";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const text = () => screen.getByTestId("text");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** Lets the part that draws the effect arrive. */
const loaded = () =>
  act(async () => {
    await import("./text-decode-letters.engine");
    await import("./text-decode-bands.engine");
  });
/** What a sighted reader sees: the glyph over each letter, or the letter itself. */
const seen = () =>
  [...text().querySelectorAll("[data-layer=base] [data-letter]")]
    .map((letter) => {
      const over = [...letter.children].slice(1) as HTMLElement[];
      const glyph = over.find(({ style }) => style.visibility === "visible");
      return glyph ? glyph.dataset.g : letter.children[0]?.textContent;
    })
    .join("");
const look = (over: Partial<TextDecodeLook> = {}) =>
  ({ ...textDecodeDefaults, ...over }) as TextDecodeLook;

async function open(props: Partial<TextDecodeProps> = {}) {
  const view = render(<TextDecode text="Theme" data-testid="text" {...props} />);
  await loaded();
  act(() => observeScreen.show(text()));
  await loaded();
  return view;
}

describe("US-MOT-23 TextDecode", () => {
  it("cycles each character through letters for 6 steps of 50 ms and lands start to end", async () => {
    await open();
    const { steps, speed, stagger, duration } = look();
    expect([steps, speed, stagger, duration]).toEqual([6, 50, 28, 260]);
    wait(100);
    expect(seen()).toMatch(/^[A-Z][a-z]{4}$/);
    expect(seen()).not.toBe("Theme");
    wait(260);
    expect(seen()[0]).toBe("T");
    expect(seen()).not.toBe("Theme");
    wait(600);
    expect(seen()).toBe("Theme");
  });

  it("lands the letters 28 ms apart in the order asked for", () => {
    expect(letterDelays(4, look())).toEqual([0, 28, 56, 84]);
    expect(letterDelays(4, look({ order: "end" }))).toEqual([84, 56, 28, 0]);
    expect(letterDelays(3, look({ order: "centre" }))).toEqual([28, 0, 28]);
    expect(letterDelays(3, look({ order: "all" }))).toEqual([0, 0, 0]);
  });

  it("cycles in accent and lands in foreground", async () => {
    await open();
    wait(100);
    const glyph = text().querySelector<HTMLElement>("[data-g]");
    expect(glyph?.style.color).toBe("var(--accent)");
    wait(2000);
    const letter = text().querySelector<HTMLElement>("[data-letter] > span");
    expect(letter?.style.color).toBe("var(--foreground)");
  });

  it("draws glyphs from the set it is given", () => {
    const from = (glyphs: TextDecodeLook["glyphs"], customGlyphs = "") =>
      glyphsFor("a", { glyphs, customGlyphs }, ["a", "b"]);
    expect(from("digits").join("")).toBe("0123456789");
    expect(from("symbols").join("")).toMatch(/^[^\p{L}\p{N}]+$/u);
    expect(from("own")).toEqual(["a", "b"]);
    expect(from("pulli")).toContain("•");
    expect(from("custom", "xy")).toEqual(["x", "y"]);
    expect(from("letters").every((glyph) => /[a-z]/.test(glyph))).toBe(true);
  });

  it("cycles Tamil text through Tamil letters, each vowel sign with its consonant", async () => {
    await open({ text: "கோலம்", preset: "tamil" });
    const letters = [...text().querySelectorAll("[data-layer=base] [data-letter] > :first-child")];
    expect(letters.map((letter) => letter.textContent)).toEqual(["கோ", "ல", "ம்"]);
    wait(100);
    expect(seen()).toMatch(/^\p{Script=Tamil}+$/u);
    expect(glyphsFor("ம்", look(), []).join("")).toMatch(/^\p{Script=Tamil}+$/u);
  });

  it.each(["roll", "flip", "fade", "signal", "static"] as const)(
    "ends effect=%s on the words, with nothing left over them",
    async (effect) => {
      await open({ effect });
      wait(5000);
      expect(seen()).toBe("Theme");
      const over = [...text().querySelectorAll<HTMLElement>("[data-layer]:not([data-layer=base])")];
      expect(over.every(({ style }) => style.visibility !== "visible")).toBe(true);
    },
  );

  it("parts two copies in chart-1 and chart-2 by up to the split, and closes them", async () => {
    await open({ effect: "signal", split: 6 });
    const copies = () => [
      ...text().querySelectorAll<HTMLElement>("[data-layer=echo1],[data-layer=echo2]"),
    ];
    const far = () =>
      copies().map(({ style }) => Number.parseFloat(style.transform.slice("translateX(".length)));
    wait(120);
    const [one = 0, other = 0] = far();
    expect(one).toBeLessThan(0);
    expect(one).toBeGreaterThanOrEqual(-6);
    expect(other).toBeCloseTo(-one);
    expect(copies().map(({ style }) => style.color)).toEqual([
      expect.stringContaining("--chart-1"),
      expect.stringContaining("--chart-2"),
    ]);
    wait(3000);
    expect(copies().every(({ style }) => style.visibility !== "visible")).toBe(true);
  });

  it("decodes again on hover, and on focus and Enter", async () => {
    await open({ trigger: "hover", intro: false });
    const target = screen.getByRole("button", { name: "Theme" });
    wait(500);
    expect(seen()).toBe("Theme");
    fireEvent.pointerEnter(target);
    wait(100);
    expect(seen()).not.toBe("Theme");
    wait(2000);
    expect(seen()).toBe("Theme");
    fireEvent.keyDown(target, { key: "Enter" });
    wait(100);
    expect(seen()).not.toBe("Theme");
  });

  it("scrambles and decodes in turn with clickMode=toggle", async () => {
    await open({ trigger: "click", clickMode: "toggle", intro: false });
    const target = screen.getByRole("button", { name: "Theme" });
    fireEvent.click(target);
    wait(3000);
    expect(seen()).not.toBe("Theme");
    fireEvent.click(target);
    wait(3000);
    expect(seen()).toBe("Theme");
  });

  it("shows a pause button only while it loops", async () => {
    const { rerender } = await open({ effect: "static", loop: true });
    fireEvent.click(screen.getByRole("button", { name: "Pause the text" }));
    expect(screen.getByRole("button", { name: "Play the text" })).toBeInTheDocument();
    rerender(<TextDecode text="Theme" data-testid="text" effect="static" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is read as its final text from the start", async () => {
    vi.useRealTimers();
    const { container } = render(<TextDecode as="h2" text="Theme published" />);
    expect(screen.getByRole("heading", { name: "Theme published" })).toBeInTheDocument();
    await loaded();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows the final text at once under reduced motion", async () => {
    systemReduces(true);
    const { unmount } = await open({ loop: true });
    expect(seen()).toBe("Theme");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <TextDecode text="Theme" data-testid="text" trigger="load" />
      </MotionConfig>,
    );
    await loaded();
    wait(100);
    expect(seen()).toBe("Theme");
    expect(text()).toHaveAttribute("data-still");
  });
});
