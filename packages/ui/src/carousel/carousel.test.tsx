import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Carousel, type CarouselProps } from ".";

function Gallery(props: CarouselProps) {
  return (
    <Carousel aria-label="Gallery" {...props}>
      <p>Saffron Cafe</p>
      <p>Nila Studios</p>
      <p>Indigo Prints</p>
      <p>Lotus Labs</p>
    </Carousel>
  );
}

const slide = (n: number) => screen.getByRole("group", { name: `Slide ${n} of 4` });
const status = () => screen.getByText(/^Slide \d of 4$/, { selector: "[aria-live]" });

function mockReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduced && query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("US-CMP-23 Carousel", () => {
  it("is a named carousel whose slides are numbered groups", () => {
    render(<Gallery />);
    const region = screen.getByRole("region", { name: "Gallery" });
    expect(region).toHaveAttribute("aria-roledescription", "carousel");
    expect(slide(1)).toHaveAttribute("aria-roledescription", "slide");
    expect(slide(4)).toBeInTheDocument();
  });

  it("moves to the next slide with Right while focus is inside and announces it", async () => {
    render(<Gallery />);
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 1" }));
    await userEvent.keyboard("{ArrowRight}");
    expect(status()).toHaveTextContent("Slide 2 of 4");
    expect(status()).toHaveAttribute("aria-live", "polite");
    expect(slide(2)).toHaveAttribute("data-active");
    expect(slide(1)).not.toHaveAttribute("data-active");
    await userEvent.keyboard("{ArrowLeft}");
    expect(status()).toHaveTextContent("Slide 1 of 4");
  });

  it("ignores the arrow keys while focus is outside", async () => {
    render(
      <>
        <button type="button">Outside</button>
        <Gallery />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Outside" }));
    await userEvent.keyboard("{ArrowRight}");
    expect(status()).toHaveTextContent("Slide 1 of 4");
  });

  it("keeps slides out of view inert, so Tab skips them", async () => {
    render(<Gallery />);
    expect(slide(1)).not.toHaveAttribute("inert");
    expect(slide(2)).toHaveAttribute("inert");
    await userEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(slide(1)).toHaveAttribute("inert");
    expect(slide(2)).not.toHaveAttribute("inert");
  });

  it("disables Previous on the first slide and Next on the last, unless it loops", async () => {
    const { rerender } = render(<Gallery />);
    const previous = screen.getByRole("button", { name: "Previous slide" });
    const next = screen.getByRole("button", { name: "Next slide" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 4" }));
    expect(next).toHaveAttribute("aria-disabled", "true");
    next.focus();
    await userEvent.keyboard("{Enter}");
    expect(status()).toHaveTextContent("Slide 4 of 4");
    rerender(<Gallery loop />);
    expect(next).not.toHaveAttribute("aria-disabled");
    await userEvent.click(next);
    expect(status()).toHaveTextContent("Slide 1 of 4");
    await userEvent.keyboard("{ArrowLeft}");
    expect(status()).toHaveTextContent("Slide 4 of 4");
  });

  it("has a dot button per position that marks the current one", async () => {
    const onIndexChange = vi.fn();
    render(<Gallery onIndexChange={onIndexChange} />);
    const dots = screen.getAllByRole("button", { name: /^Go to slide/ });
    expect(dots).toHaveLength(4);
    expect(dots[0]).toHaveAttribute("aria-current", "true");
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 3" }));
    expect(screen.getByRole("button", { name: "Go to slide 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(dots[0]).not.toHaveAttribute("aria-current");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("shows several slides per view, with one dot per position", () => {
    render(<Gallery slidesPerView={2} />);
    expect(screen.getAllByRole("button", { name: /^Go to slide/ })).toHaveLength(3);
    expect(slide(2)).not.toHaveAttribute("inert");
    expect(slide(3)).toHaveAttribute("inert");
    expect(screen.getByRole("region").style.getPropertyValue("--slides-per-view")).toBe("2");
  });

  it("moves with Down and Up when vertical", async () => {
    render(<Gallery orientation="vertical" />);
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 1" }));
    await userEvent.keyboard("{ArrowDown}");
    expect(status()).toHaveTextContent("Slide 2 of 4");
    await userEvent.keyboard("{ArrowRight}");
    expect(status()).toHaveTextContent("Slide 2 of 4");
  });

  it("snaps each slide into place so a swipe lands on a slide", () => {
    render(<Gallery />);
    const viewport = slide(1).parentElement as HTMLElement;
    expect(viewport.className).toMatch(/\bsnap-x snap-mandatory overflow-x-auto\b/);
    expect(viewport.className).toMatch(/motion-reduce:scroll-auto/);
    expect(slide(1).className).toMatch(/\bsnap-start\b/);
  });

  describe("autoplay", () => {
    it("moves on by itself, always shows a pause button, and stays quiet while running", () => {
      mockReducedMotion(false);
      vi.useFakeTimers();
      render(<Gallery autoplay={3000} />);
      expect(screen.getByRole("button", { name: "Pause slides" })).toBeInTheDocument();
      expect(status()).toHaveAttribute("aria-live", "off");
      act(() => vi.advanceTimersByTime(3000));
      expect(status()).toHaveTextContent("Slide 2 of 4");
      act(() => vi.advanceTimersByTime(9000));
      // It wraps from the last slide back to the first.
      expect(status()).toHaveTextContent("Slide 1 of 4");
      fireEvent.click(screen.getByRole("button", { name: "Pause slides" }));
      act(() => vi.advanceTimersByTime(9000));
      expect(status()).toHaveTextContent("Slide 1 of 4");
      expect(screen.getByRole("button", { name: "Play slides" })).toBeInTheDocument();
    });

    it("stops while the slides are hovered", () => {
      mockReducedMotion(false);
      vi.useFakeTimers();
      render(<Gallery autoplay={3000} />);
      const viewport = slide(1).parentElement as HTMLElement;
      fireEvent.mouseEnter(viewport);
      act(() => vi.advanceTimersByTime(9000));
      expect(status()).toHaveTextContent("Slide 1 of 4");
      fireEvent.mouseLeave(viewport);
      act(() => vi.advanceTimersByTime(3000));
      expect(status()).toHaveTextContent("Slide 2 of 4");
    });

    it("stops while focus is inside", () => {
      mockReducedMotion(false);
      vi.useFakeTimers();
      render(
        <>
          <Gallery autoplay={3000} />
          <button type="button">Outside</button>
        </>,
      );
      const next = screen.getByRole("button", { name: "Next slide" });
      act(() => next.focus());
      act(() => vi.advanceTimersByTime(9000));
      expect(status()).toHaveTextContent("Slide 1 of 4");
      act(() => screen.getByRole("button", { name: "Outside" }).focus());
      act(() => vi.advanceTimersByTime(3000));
      expect(status()).toHaveTextContent("Slide 2 of 4");
    });

    it("never starts with reduced motion, but the person can start it", () => {
      mockReducedMotion(true);
      vi.useFakeTimers();
      render(<Gallery autoplay={3000} />);
      act(() => vi.advanceTimersByTime(9000));
      expect(status()).toHaveTextContent("Slide 1 of 4");
      const play = screen.getByRole("button", { name: "Play slides" });
      fireEvent.click(play);
      expect(screen.getByRole("button", { name: "Pause slides" })).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(3000));
      expect(status()).toHaveTextContent("Slide 2 of 4");
    });
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Gallery />
        <Gallery aria-label="Autoplay gallery" autoplay={3000} slidesPerView={2} loop />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
