import { MotionConfig } from "@kolamui/motion";
import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

const tracks = () => [
  ...screen.getByTestId("marquee").querySelectorAll(":scope > div:first-of-type > div"),
];
const strip = () => screen.getByTestId("marquee").querySelector(":scope > div") as HTMLElement;
const ends = () => [...screen.getByTestId("marquee").querySelectorAll(":scope > [aria-hidden]")];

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

const mask = "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]";

describe("US-MOT-47 Marquee edges", () => {
  it("has hard ends by default", () => {
    render(<Logos />);
    expect(screen.getByTestId("marquee").innerHTML).not.toContain("mask-image");
    expect(ends()).toHaveLength(0);
  });

  it("fades both ends into the background, leaving the focus ring whole", () => {
    render(<Logos edges="fade" />);
    expect(strip().className.split(" ")).toContain(mask);
    expect(screen.getByTestId("marquee").className).not.toContain("mask-image");
  });

  it.each(["blur", "glass"] as const)(
    "puts %s over both ends, or a fade where the browser can't blur",
    (edges) => {
      render(<Logos edges={edges} />);
      expect(ends()).toHaveLength(2);
      for (const end of ends()) {
        expect(end.className).toMatch(/(^| )hidden( |$)/);
        expect(end.className).toContain("supports-[backdrop-filter]:block");
        expect(end.className).toContain("pointer-events-none");
      }
      expect(strip().className.split(" ")).toContain(`not-supports-[backdrop-filter]:${mask}`);
    },
  );

  it("draws glass with the look's own floating surface", () => {
    render(<Logos edges="glass" />);
    expect(ends()[0]?.className).toContain("var(--float-filter,");
    expect(ends()[0]?.className).toContain("var(--float-bg,");
  });
});

describe("US-MOT-47 Marquee scrollBoost", () => {
  let top = 0;
  let now = 0;
  let frames: FrameRequestCallback[] = [];
  const animations = new Map<Element, { playbackRate: number }>();
  const rates = () => tracks().map((track) => animations.get(track)?.playbackRate);
  /** Runs the frames asked for so far, `ms` later. */
  const pass = (ms: number) => {
    now += ms;
    const due = frames;
    frames = [];
    for (const frame of due) frame(now);
  };
  const scrollBy = (pixels: number) => {
    top -= pixels;
    document.dispatchEvent(new Event("scroll"));
  };
  const show = (props: Partial<Parameters<typeof Marquee>[0]>) => {
    render(<Logos {...props} />);
    for (const track of tracks()) {
      const animation = { playbackRate: 1 };
      animations.set(track, animation);
      (track as { getAnimations: unknown }).getAnimations = () => [animation];
    }
    strip().getBoundingClientRect = () => ({ top }) as DOMRect;
    strip().style.setProperty("--duration-slow", "300ms");
    act(() => observeScreen.show(screen.getByTestId("marquee")));
  };
  beforeEach(() => {
    [top, now, frames] = [0, 0, []];
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("speeds up with the page's scroll and eases back within --duration-slow", () => {
    show({ scrollBoost: true });
    expect(rates()).toEqual([1, 1]);
    now = 1000;
    scrollBy(20);
    pass(0);
    const fast = rates()[0] as number;
    expect(fast).toBeGreaterThan(2);
    expect(rates()[1]).toBe(fast);
    pass(150);
    const easing = rates()[0] as number;
    expect(easing).toBeLessThan(fast);
    expect(easing).toBeGreaterThan(1);
    pass(150);
    expect(rates()).toEqual([1, 1]);
    expect(frames).toHaveLength(0);
  });

  it("never runs faster than four times its speed", () => {
    show({ scrollBoost: true });
    now = 1000;
    scrollBy(5000);
    pass(0);
    expect(rates()).toEqual([4, 4]);
  });

  it("ignores scrolling without scrollBoost and with reduced motion", () => {
    show({});
    scrollBy(400);
    pass(16);
    expect(rates()).toEqual([1, 1]);
    cleanup();
    systemReduces(true);
    show({ scrollBoost: true });
    scrollBy(400);
    pass(16);
    expect(rates()).toEqual([1, 1]);
  });
});

describe("US-MOT-47 Marquee bent ends", () => {
  const show = (props: Partial<Parameters<typeof Marquee>[0]> = {}) =>
    render(
      <Marquee label="Photos" data-testid="marquee" edges="bend" {...props}>
        <img src="/a.webp" alt="A tram" />
        <a href="/cliffs">
          <img src="/b.webp" alt="Sea cliffs" />
        </a>
      </Marquee>,
    );

  it("keeps the real images for screen readers and links, and hides the drawing from them", async () => {
    const { container } = show();
    expect(screen.getByRole("img", { name: "A tram" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sea cliffs" })).toBeInTheDocument();
    expect(container.querySelector("canvas")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("fades both ends where it can't be drawn, such as without WebGL2", async () => {
    show();
    const marquee = screen.getByTestId("marquee");
    await act(async () => observeScreen.show(marquee));
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(marquee).not.toHaveAttribute("data-drawn");
    expect(strip().className.split(" ")).toContain(`group-not-data-drawn/marquee:${mask}`);
  });

  it("has no canvas with any other ends", () => {
    const { container } = render(<Logos edges="fade" />);
    expect(container.querySelector("canvas")).toBeNull();
  });
});

describe("US-MOT-47 Marquee drag", () => {
  const animation = {
    currentTime: 1000,
    effect: { getComputedTiming: () => ({ duration: 4000 }) },
  };
  const show = (props: Partial<Parameters<typeof Marquee>[0]> = {}) => {
    animation.currentTime = 1000;
    render(<Logos drag {...props} />);
    for (const track of tracks()) {
      Object.defineProperty(track, "offsetWidth", { value: 400 });
      (track as { getAnimations: unknown }).getAnimations = () =>
        track === tracks()[0] ? [animation] : [];
    }
    return screen.getByTestId("marquee");
  };
  const pointer = (type: string, target: Element, x: number) =>
    target.dispatchEvent(
      Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x }), {
        pointerId: 1,
      }),
    );

  it("takes the strip along with the pointer, once a press has slipped far enough", () => {
    const marquee = show();
    pointer("pointerdown", marquee, 100);
    pointer("pointermove", marquee, 97);
    expect(animation.currentTime).toBe(1000);
    pointer("pointermove", marquee, 60);
    // 40 of 400 px toward the start edge is a tenth of a pass.
    expect(animation.currentTime).toBe(1400);
    expect(marquee).toHaveAttribute("data-dragging");
    pointer("pointermove", marquee, 260);
    // Back past the start of the pass, it comes round at its end.
    expect(animation.currentTime).toBe(3400);
  });

  it("follows no link at the end of a drag, and follows it on a plain click", () => {
    const marquee = show();
    const link = screen.getByRole("link", { name: "Globex" });
    const click = () => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true });
      link.dispatchEvent(event);
      return event.defaultPrevented;
    };
    pointer("pointerdown", link, 100);
    pointer("pointermove", marquee, 60);
    pointer("pointerup", marquee, 60);
    expect(click()).toBe(true);
    pointer("pointerdown", link, 100);
    pointer("pointerup", link, 100);
    return new Promise<void>((done) =>
      setTimeout(() => {
        link.addEventListener("click", (event) => {
          expect(event.defaultPrevented).toBe(false);
          event.preventDefault();
        });
        click();
        done();
      }),
    );
  });

  it("moves with the Left and Right keys while it has focus", async () => {
    const marquee = show();
    marquee.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await vi.waitFor(() => expect(animation.currentTime).toBeGreaterThan(1000));
  });

  it("can't be dragged with reduced motion, or unless asked", () => {
    systemReduces(true);
    const marquee = show();
    expect(marquee.className).not.toContain("cursor-grab");
    pointer("pointerdown", marquee, 100);
    pointer("pointermove", marquee, 20);
    expect(animation.currentTime).toBe(1000);
    cleanup();
    systemReduces(false);
    const plain = show({ drag: false });
    pointer("pointerdown", plain, 100);
    pointer("pointermove", plain, 20);
    expect(animation.currentTime).toBe(1000);
  });
});
