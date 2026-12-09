import { type MotionScheme, motionSchemeDeclarations, tokens } from "@kolamui/tokens";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  defineMotionPreset,
  Motion,
  MotionConfig,
  MotionList,
  type MotionPreset,
  type MotionPresetReduced,
} from "./index";

// What a project's preset file does: it declares the name, so `preset` accepts it.
declare module "./presets" {
  interface CustomMotionPresets {
    "drop-in": true;
    "nudge-row": true;
  }
}

const animate = vi.hoisted(() => vi.fn((..._args: unknown[]) => ({ stop() {} })));
vi.mock("motion", () => ({ animate }));

/** Makes the system ask for reduced motion, or not. */
function systemReduces(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

/** A wrapper with a scheme's motion tokens on it, as a theme block sets them on the page. */
function Scheme({ scheme, children }: { scheme: MotionScheme; children: React.ReactNode }) {
  return (
    <div style={motionSchemeDeclarations(tokens, scheme) as React.CSSProperties}>{children}</div>
  );
}

const dropIn = defineMotionPreset({ name: "drop-in", reduced: "fade" });
defineMotionPreset({ name: "nudge-row", reduced: "none" });
// The story's spring preset. Its name stays undeclared here, so the other tests can still check
// that an undeclared name is a type error; a project's preset file declares it.
const wobble = defineMotionPreset({
  name: "wobble",
  spring: "bouncy",
  from: { scale: 0.9 },
  reduced: "fade",
});
const wobbleName = wobble.name as MotionPreset;

afterEach(() => {
  animate.mockClear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("US-MOT-14", () => {
  it("defineMotionPreset returns the preset with its name and reduced form", () => {
    expect(dropIn).toEqual({ name: "drop-in", reduced: "fade" });
    expect(wobble).toEqual({
      name: "wobble",
      spring: "bouncy",
      from: { scale: 0.9 },
      reduced: "fade",
    });
  });

  it("a declared name is a valid preset, and an undeclared one is still a type error", () => {
    expectTypeOf<"drop-in">().toExtend<MotionPreset>();
    expectTypeOf<"fade-up">().toExtend<MotionPreset>();
    expectTypeOf<"drop-out">().not.toExtend<MotionPreset>();
    render(<Motion preset="drop-in">Toast</Motion>);
    // @ts-expect-error a name no preset file declares.
    render(<Motion preset="drop-out">Toast</Motion>);
  });

  it("reduced is required, and takes fade or none", () => {
    expectTypeOf<MotionPresetReduced>().toEqualTypeOf<"fade" | "none">();
    // @ts-expect-error a preset with no reduced form.
    defineMotionPreset({ name: "no-reduced-form" });
    // @ts-expect-error a spring preset with no reduced form.
    defineMotionPreset({ name: "no-reduced-spring", spring: "bouncy", from: { scale: 0.9 } });
    // @ts-expect-error a form no preset has.
    defineMotionPreset({ name: "odd-reduced-form", reduced: "slide" });
  });

  it("puts the custom name on the wrapper, like a built-in preset, with no warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <Motion preset="drop-in" data-testid="motion">
          Toast
        </Motion>
        <MotionList preset="drop-in" data-testid="list">
          <p>One</p>
        </MotionList>
      </>,
    );
    expect(screen.getByTestId("motion")).toHaveAttribute("data-motion", "drop-in");
    expect(screen.getByTestId("list")).toHaveAttribute("data-motion-list", "drop-in");
    expect(screen.getByTestId("motion")).not.toHaveAttribute("data-motion-reduced");
    expect(warn).not.toHaveBeenCalled();
    // A CSS preset never loads Motion.
    expect(animate).not.toHaveBeenCalled();
  });

  it("lets duration, ease and delay replace a custom preset's timing", () => {
    render(
      <Motion preset="drop-in" duration={320} ease="standard" delay={40} data-testid="motion">
        Toast
      </Motion>,
    );
    const style = screen.getByTestId("motion").style;
    expect(style.getPropertyValue("--k-motion-duration")).toBe("320ms");
    expect(style.getPropertyValue("--k-motion-ease")).toBe("var(--ease-standard)");
    expect(style.getPropertyValue("--k-motion-delay")).toBe("40ms");
  });

  it("still warns in development about a name nothing has defined", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error a name no preset file declares.
    render(<Motion preset="never-defined">Card</Motion>);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'Motion preset "never-defined" isn\'t a built-in preset or one added with defineMotionPreset. Import the file that defines it where your app starts.',
    );
  });

  it("refuses a built-in name: the built-in preset stays, and development says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error a built-in name can't be defined again.
    defineMotionPreset({ name: "pop", spring: "gentle", from: { scale: 0.2 }, reduced: "none" });
    expect(warn).toHaveBeenCalledWith(
      'Motion preset "pop" is a built-in preset, so this one is ignored. Give it another name.',
    );
    systemReduces(false);
    render(
      <Scheme scheme="standard">
        <Motion preset="pop" data-testid="pop">
          Card
        </Motion>
      </Scheme>,
    );
    expect(screen.getByTestId("pop")).not.toHaveAttribute("data-motion-reduced");
  });

  for (const scheme of ["standard", "expressive", "calm"] as const) {
    it(`a spring preset plays on --spring-bouncy of the ${scheme} scheme, like pop`, async () => {
      systemReduces(false);
      render(
        <Scheme scheme={scheme}>
          <Motion preset={wobbleName} data-testid="wobble">
            Card
          </Motion>
          <Motion preset="pop" data-testid="pop">
            Card
          </Motion>
        </Scheme>,
      );
      const element = screen.getByTestId("wobble");
      // It holds its starting size until Motion has loaded.
      expect(element.style.transform).toBe("scale(0.9)");
      await waitFor(() => expect(animate).toHaveBeenCalledTimes(2));
      const bouncy = tokens.motion.schemes[scheme]["spring-bouncy"];
      const spring = { type: "spring", ...bouncy, delay: 0 };
      const [target, keyframes, options] = animate.mock.calls.find(
        ([node]) => node === element,
      ) as unknown as [HTMLElement, Record<string, number[]>, Record<string, unknown>];
      expect(target).toBe(element);
      expect(keyframes).toEqual({ scale: [0.9, 1] });
      expect(options.scale).toEqual(spring);
      // pop runs on the same spring.
      const pop = animate.mock.calls.find(
        ([node]) => node === screen.getByTestId("pop"),
      ) as unknown as [HTMLElement, Record<string, number[]>, Record<string, unknown>];
      expect(pop[1]).toEqual({ opacity: [0, 1], scale: [0.6, 1] });
      expect(pop[2].scale).toEqual(spring);
    });
  }

  it("a spring preset starts from every value in from, after the wrapper's delay", async () => {
    systemReduces(false);
    defineMotionPreset({
      name: "swing-in",
      spring: "gentle",
      from: { opacity: 0, x: -8, y: 12, rotate: -4 },
      reduced: "fade",
    });
    render(
      <Scheme scheme="standard">
        <Motion preset={"swing-in" as MotionPreset} delay={80} data-testid="swing">
          Card
        </Motion>
      </Scheme>,
    );
    const element = screen.getByTestId("swing");
    expect(element.style.opacity).toBe("0");
    expect(element.style.transform).toBe("translate(-8px, 12px) rotate(-4deg)");
    await waitFor(() => expect(animate).toHaveBeenCalledTimes(1));
    const [, keyframes, options] = animate.mock.calls[0] as unknown as [
      HTMLElement,
      Record<string, number[]>,
      Record<string, Record<string, unknown>>,
    ];
    expect(keyframes).toEqual({ opacity: [0, 1], x: [-8, 0], y: [12, 0], rotate: [-4, 0] });
    const gentle = tokens.motion.schemes.standard["spring-gentle"];
    expect(options.x).toEqual({ type: "spring", ...gentle, delay: 0.08 });
    expect(options.opacity).toEqual({ duration: 0.12, ease: "linear", delay: 0.08 });
  });

  it("with reduced motion a spring preset never runs: the element is at its end state", async () => {
    systemReduces(true);
    render(
      <Scheme scheme="standard">
        <Motion preset={wobbleName} data-testid="wobble">
          Card
        </Motion>
      </Scheme>,
    );
    await Promise.resolve();
    expect(animate).not.toHaveBeenCalled();
    expect(screen.getByTestId("wobble").style.transform).toBe("");
  });

  it('MotionConfig reducedMotion="always" stops a spring preset too', async () => {
    systemReduces(false);
    render(
      <Scheme scheme="standard">
        <MotionConfig reducedMotion="always">
          <Motion preset={wobbleName} data-testid="wobble">
            Card
          </Motion>
        </MotionConfig>
      </Scheme>,
    );
    await Promise.resolve();
    expect(animate).not.toHaveBeenCalled();
  });

  it('marks a preset defined with reduced: "none", so the CSS keeps it still', () => {
    render(
      <>
        <Motion preset="nudge-row" data-testid="motion">
          Row
        </Motion>
        <MotionList preset="nudge-row" data-testid="list">
          <p>One</p>
        </MotionList>
      </>,
    );
    expect(screen.getByTestId("motion")).toHaveAttribute("data-motion-reduced", "none");
    expect(screen.getByTestId("list")).toHaveAttribute("data-motion-reduced", "none");
  });
});
