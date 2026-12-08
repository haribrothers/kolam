import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Motion, MotionList } from "./index";

afterEach(() => {
  vi.restoreAllMocks();
});

/** A form that takes a long time to animate in. */
function Form() {
  const [clicks, setClicks] = useState(0);
  return (
    <Motion preset="fade-up" duration={4000}>
      <label>
        Name <input />
      </label>
      <button type="button" onClick={() => setClicks((n) => n + 1)}>
        Clicked {clicks}
      </button>
    </Motion>
  );
}

describe("US-MOT-02", () => {
  it("puts the preset on the wrapper and leaves the content as it is", async () => {
    const { container } = render(
      <Motion preset="fade-up" data-testid="motion">
        <article>
          <h2>Revenue</h2>
        </article>
      </Motion>,
    );
    const motion = screen.getByTestId("motion");
    expect(motion).toHaveAttribute("data-motion", "fade-up");
    expect(motion.tagName).toBe("DIV");
    expect(screen.getByRole("heading", { name: "Revenue" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("puts a list preset on the list and keeps its children as its direct children", async () => {
    const { container } = render(
      <MotionList as="ul" preset="fade-up" stagger="fast" aria-label="Orders">
        <li>One</li>
        <li>Two</li>
      </MotionList>,
    );
    const list = screen.getByRole("list", { name: "Orders" });
    expect(list).toHaveAttribute("data-motion-list", "fade-up");
    expect(screen.getAllByRole("listitem").map((item) => item.parentElement)).toEqual([list, list]);
    // "fast" is the --stagger token, so the list writes no stagger of its own.
    expect(list.style.getPropertyValue("--k-stagger")).toBe("");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("takes a stagger in milliseconds", () => {
    render(
      <MotionList preset="fade" stagger={60} data-testid="list">
        <p>One</p>
      </MotionList>,
    );
    expect(screen.getByTestId("list").style.getPropertyValue("--k-stagger")).toBe("60ms");
  });

  it("lets duration, ease and delay replace the preset's timing", () => {
    render(
      <Motion preset="fade-up" duration={320} ease="enter" delay={40} data-testid="motion">
        Card
      </Motion>,
    );
    const style = screen.getByTestId("motion").style;
    expect(style.getPropertyValue("--k-motion-duration")).toBe("320ms");
    expect(style.getPropertyValue("--k-motion-ease")).toBe("var(--ease-enter)");
    expect(style.getPropertyValue("--k-motion-delay")).toBe("40ms");
  });

  it("handles clicks and typing in content that is animating in", async () => {
    const user = userEvent.setup();
    render(<Form />);
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Asha");
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Asha");
    expect(screen.getByRole("button")).toHaveTextContent("Clicked 1");
  });

  it("warns in development about a preset name that isn't built in", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error an unknown preset name is a type error.
    render(<Motion preset="wobble">Card</Motion>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Motion preset "wobble"'));
  });
});
