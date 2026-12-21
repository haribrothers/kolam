import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { implementations } from ".";

/** The stars' fill, as the person sees it: full, half or none for each star. */
function fills(container: HTMLElement): string[] {
  return [...container.querySelectorAll("[data-slot=rating-star]")].map((star) => {
    const full = star.querySelector("[data-fill]")?.getAttribute("data-fill");
    return full ?? "none";
  });
}

/** Puts a star's box at a place on screen, so the pointer can rest on part of it. */
function placeStar(star: Element, left: number) {
  star.getBoundingClientRect = () =>
    ({
      left,
      right: left + 20,
      top: 0,
      bottom: 20,
      width: 20,
      height: 20,
      x: left,
      y: 0,
    }) as DOMRect;
}

describe.each(eachPrimitive(implementations))("US-CMP-53 Rating (%s)", (_name, Rating) => {
  it("is a radio group named by its label, with five radios named 1 star to 5 stars and 3 stars checked", async () => {
    const { container } = render(<Rating max={5} defaultValue={3} label="Rate this course" />);
    const group = screen.getByRole("radiogroup", { name: "Rate this course" });
    const radios = screen.getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "1 star",
      "2 stars",
      "3 stars",
      "4 stars",
      "5 stars",
    ]);
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
    expect(group).toBeVisible();
    expect(fills(container)).toEqual(["full", "full", "full", "none", "none"]);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("previews stars one to four while the pointer rests on the fourth, lifts it 2 px toward the pointer and keeps the value 3 until a click", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Rating defaultValue={3} label="Rate this course" onValueChange={onValueChange} />,
    );
    const stars = [...container.querySelectorAll("[data-slot=rating-star]")];
    for (const [index, star] of stars.entries()) placeStar(star, index * 24);
    const fourth = stars[3] as HTMLElement;
    // The pointer rests above the fourth star's centre, so it lifts straight up by 2 px.
    fireEvent.pointerMove(fourth.querySelector("[data-slot=rating-radio]") as Element, {
      clientX: 82,
      clientY: 0,
    });
    expect(fills(container)).toEqual(["full", "full", "full", "full", "none"]);
    expect(fourth.style.getPropertyValue("--rating-lift-x")).toBe("0.00px");
    expect(fourth.style.getPropertyValue("--rating-lift-y")).toBe("-2.00px");
    expect(fourth.className).toContain(
      "motion-safe:[translate:var(--rating-lift-x,0px)_var(--rating-lift-y,0px)]",
    );
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(4);
    expect(screen.getByRole("radio", { name: "4 stars" })).toHaveAttribute("aria-checked", "true");
    fireEvent.pointerLeave(screen.getByRole("radiogroup"));
    expect(fourth.style.getPropertyValue("--rating-lift-y")).toBe("");
  });

  it("fades the preview in over --duration-fast and settles the lift with --spring-snappy", () => {
    const { container } = render(<Rating defaultValue={3} label="Rate this course" />);
    const fill = container.querySelector("[data-slot=rating-star] [data-fill]") as HTMLElement;
    expect(fill.className).toContain("duration-(--duration-fast)");
    const star = container.querySelector("[data-slot=rating-star]") as HTMLElement;
    expect(star.className).toContain("motion-safe:ease-(--rating-spring,var(--ease-standard))");
  });

  it("raises the value by one with Right or Up and lowers it with Left or Down; Home sets the lowest and End sets max", async () => {
    const onValueChange = vi.fn();
    render(<Rating defaultValue={3} label="Rate this course" onValueChange={onValueChange} />);
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("radio", { name: "5 stars" })).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{ArrowLeft}");
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    await userEvent.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    await userEvent.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("radio", { name: "5 stars" })).toHaveAttribute("aria-checked", "true");
  });

  it("moves by a half with allowHalf", async () => {
    const onValueChange = vi.fn();
    render(
      <Rating allowHalf defaultValue={3} label="Rate this course" onValueChange={onValueChange} />,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(3.5);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(2.5);
    await userEvent.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0.5);
  });

  it("in RTL, Right lowers the value and Left raises it", async () => {
    const onValueChange = vi.fn();
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Rating defaultValue={3} label="Rate this course" onValueChange={onValueChange} />
      </div>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(2);
    await userEvent.keyboard("{ArrowLeft}");
    expect(onValueChange).toHaveBeenLastCalledWith(3);
  });

  it("with allowHalf a click on the left half of the third star sets 2.5 and shows it half filled", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Rating allowHalf defaultValue={1} label="Rate this course" onValueChange={onValueChange} />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(10);
    const third = container.querySelectorAll("[data-slot=rating-star]")[2] as HTMLElement;
    const leftHalf = third.querySelectorAll("[data-slot=rating-radio]")[0] as HTMLElement;
    expect(leftHalf).toHaveAttribute("aria-label", "2.5 stars");
    expect(leftHalf.className).toContain("start-0 w-1/2");
    await userEvent.click(leftHalf);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(2.5);
    fireEvent.pointerLeave(screen.getByRole("radiogroup"));
    expect(fills(container)).toEqual(["full", "full", "half", "none", "none"]);
    expect(third.querySelectorAll("[data-fill]")[1]?.className).toContain(
      "[clip-path:inset(0_50%_0_0)] rtl:[clip-path:inset(0_0_0_50%)]",
    );
  });

  it("with clearable a click on the checked star sets 0 and the group reads No rating", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Rating clearable defaultValue={3} label="Rate this course" onValueChange={onValueChange} />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(0);
    fireEvent.pointerLeave(screen.getByRole("radiogroup"));
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription("No rating");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-checked", "false");
    }
    expect(fills(container)).toEqual(["none", "none", "none", "none", "none"]);
  });

  it("without clearable a click on the checked star keeps it", async () => {
    const onValueChange = vi.fn();
    render(<Rating defaultValue={3} label="Rate this course" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
  });

  it("read-only with 4.5 is not focusable, shows four and a half stars and reads Rated 4.5 out of 5", async () => {
    const { container } = render(
      <>
        <Rating readOnly value={4.5} label="Average" />
        <button type="button">Next</button>
      </>,
    );
    expect(screen.getByRole("img", { name: "Rated 4.5 out of 5" })).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(fills(container)).toEqual(["full", "full", "full", "full", "half"]);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it("disabled is skipped by Tab and ignores the pointer", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <>
        <Rating disabled defaultValue={4} label="Closed" onValueChange={onValueChange} />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    const star = container.querySelector("[data-slot=rating-star]") as HTMLElement;
    placeStar(star, 0);
    fireEvent.pointerMove(star, { clientX: 10, clientY: 10 });
    expect(star.style.getPropertyValue("--rating-lift-y")).toBe("");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("sizes its stars sm 16 px, md 20 px and lg 24 px", () => {
    for (const [size, px] of [
      ["sm", "16"],
      ["md", "20"],
      ["lg", "24"],
    ] as const) {
      const { container, unmount } = render(<Rating size={size} label="Rate" />);
      expect(container.querySelector("svg")).toHaveAttribute("width", px);
      unmount();
    }
  });

  it("wraps the whole group in the focus ring and gives each star a 44 px target on touch screens", () => {
    render(<Rating defaultValue={3} label="Rate this course" />);
    const group = screen.getByRole("radiogroup");
    expect(group.className).toContain("has-focus-visible:shadow-focus-ring");
    const star = group.querySelector("[data-slot=rating-star]") as HTMLElement;
    expect(star.className).toContain("pointer-coarse:size-touch-min");
  });

  it("on a touch screen a drag across the stars sets the value where the finger lifts", () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Rating defaultValue={1} label="Rate this course" onValueChange={onValueChange} />,
    );
    const stars = [...container.querySelectorAll("[data-slot=rating-star]")];
    for (const [index, star] of stars.entries()) placeStar(star, index * 24);
    const first = stars[0]?.querySelector("[data-slot=rating-radio]") as Element;
    const fourth = stars[3]?.querySelector("[data-slot=rating-radio]") as Element;
    fireEvent.pointerDown(first, { pointerType: "touch", clientX: 10, clientY: 10 });
    fireEvent.pointerMove(stars[2] as Element, { pointerType: "touch", clientX: 58, clientY: 10 });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(fourth, { pointerType: "touch", clientX: 82, clientY: 10 });
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(4);
  });

  it("inside a form, name posts the number and required with 0 shows Choose a rating", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const { container } = render(
      <form>
        <Rating name="score" required label="Rate this course" />
        <button type="submit">Send</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    form.addEventListener("submit", onSubmit);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a rating")).toBeVisible();
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription(/Choose a rating/);
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(screen.queryByText("Choose a rating")).toBeNull();
    expect(new FormData(form).get("score")).toBe("4");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<Rating value={2} label="Rate" />);
    expect(screen.getByRole("radio", { name: "2 stars" })).toHaveAttribute("aria-checked", "true");
    rerender(<Rating value={5} label="Rate" />);
    expect(screen.getByRole("radio", { name: "5 stars" })).toHaveAttribute("aria-checked", "true");
  });

  it("with reduced motion still shows the preview and nothing lifts", () => {
    const { container } = render(
      <div data-reduced-motion="always">
        <Rating defaultValue={1} label="Rate this course" />
      </div>,
    );
    const stars = [...container.querySelectorAll("[data-slot=rating-star]")];
    for (const [index, star] of stars.entries()) placeStar(star, index * 24);
    act(() => {
      fireEvent.pointerMove(stars[2] as Element, { clientX: 58, clientY: 2 });
    });
    expect(fills(container)).toEqual(["full", "full", "full", "none", "none"]);
    // The lift is only drawn under motion-safe, and the spring is not sampled.
    const third = stars[2] as HTMLElement;
    expect(third.className).not.toMatch(/(^|\s)\[translate:/);
    expect(screen.getByRole("radiogroup").style.getPropertyValue("--rating-spring")).toBe("");
  });
});

describe("US-CMP-53 Rating inside a Field", () => {
  for (const name of ["base-ui", "radix"] as const) {
    it(`is named by the Field's label and posts its number (${name})`, async () => {
      const Rating = implementations[name];
      const Field = fieldImplementations[name];
      const { container } = render(
        <PrimitivesProvider value={name}>
          <form>
            <Field label="How was the course?" required>
              <Rating name="score" required />
            </Field>
          </form>
        </PrimitivesProvider>,
      );
      const group = await screen.findByRole("radiogroup", { name: /How was the course\?/ });
      expect(group).toHaveAttribute("aria-required", "true");
      await userEvent.click(screen.getByRole("radio", { name: "2 stars" }));
      expect(new FormData(container.querySelector("form") as HTMLFormElement).get("score")).toBe(
        "2",
      );
    });
  }
});
