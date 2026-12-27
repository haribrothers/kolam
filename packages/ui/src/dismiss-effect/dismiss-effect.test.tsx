import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { DismissEffect, type DismissEffectHandle } from ".";

/** jsdom has no Web Animations: each `animate` call is recorded and ends at once. */
function recordAnimations() {
  const calls: { element: Element; keyframes: Keyframe[] }[] = [];
  Element.prototype.animate = function (this: Element, keyframes: Keyframe[]) {
    calls.push({ element: this, keyframes });
    return { cancel() {}, finished: Promise.resolve() } as unknown as Animation;
  } as never;
  return calls;
}

afterEach(() => {
  // jsdom has none of its own to restore.
  Reflect.deleteProperty(Element.prototype, "animate");
});

const flush = () => act(async () => {});

function Notice(props: Parameters<typeof DismissEffect>[0]) {
  return (
    <DismissEffect data-testid="effect" {...props}>
      <article>
        <h3 id="title">Trial ends soon</h3>
        <a href="#plans">See plans</a>
        <button type="button" data-dismiss="">
          Dismiss
        </button>
      </article>
    </DismissEffect>
  );
}

describe("US-MOT-63 DismissEffect", () => {
  it("shreds the card into strips that fall away when Dismiss is pressed, then runs onDismissed", async () => {
    const calls = recordAnimations();
    const onDismissed = vi.fn();
    const { container } = render(<Notice onDismissed={onDismissed} />);
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    // Eight strips, each a copy of the card clipped to its share.
    const strips = calls.filter((call) =>
      String(call.element.getAttribute("style")).includes("inset("),
    );
    expect(strips).toHaveLength(8);
    expect(String(strips.at(-1)?.keyframes.at(-1)?.transform)).toContain("rotateX(");
    // The cuts open early: by a fifth of the way the outer strips have moved apart.
    const cut = strips.at(-1)?.keyframes[1];
    expect(Number(cut?.offset)).toBeLessThanOrEqual(0.25);
    expect(String(cut?.transform)).toMatch(/^translate3d\((?!0px)[\d.]+px,/);
    await flush();
    expect(onDismissed).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("effect")).not.toBeVisible();
  });

  it("balls the card up for crumple, and tears it in two for tear", async () => {
    let calls = recordAnimations();
    const { unmount } = render(<Notice style="crumple" />);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(String(calls[0]?.keyframes.at(-1)?.clipPath)).toMatch(/^polygon\(/);
    expect(String(calls[0]?.keyframes.at(-1)?.transform)).toContain("scale(.42)");
    await flush();
    unmount();
    calls = recordAnimations();
    render(<Notice style="tear" />);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    const halves = calls.filter((call) =>
      String(call.element.getAttribute("style")).includes("polygon("),
    );
    expect(halves).toHaveLength(2);
    await flush();
  });

  it("takes the item out of the tab order as its exit starts, and hides its copies", async () => {
    recordAnimations();
    render(
      <>
        <Notice />
        <button type="button">After</button>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    const item = screen.getByTestId("effect").firstElementChild as HTMLElement;
    expect(item.inert).toBe(true);
    expect(item).toHaveAttribute("aria-hidden", "true");
    const layer = screen.getByTestId("effect").lastElementChild as HTMLElement;
    expect(layer).toHaveAttribute("aria-hidden", "true");
    // Copies carry no ids, so nothing on the page is named twice.
    expect(layer.querySelector("[id]")).toBeNull();
    await flush();
  });

  it("dismisses once however often the button is pressed", async () => {
    recordAnimations();
    const onDismissed = vi.fn();
    const handle = createRef<DismissEffectHandle>();
    render(<Notice onDismissed={onDismissed} ref={handle} />);
    const dismiss = screen.getByRole("button", { name: "Dismiss" });
    fireEvent.click(dismiss);
    fireEvent.click(dismiss);
    act(() => {
      handle.current?.dismiss();
    });
    await flush();
    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it("is started by a button, from the keyboard as well", async () => {
    recordAnimations();
    const onDismissed = vi.fn();
    render(<Notice onDismissed={onDismissed} />);
    fireEvent.click(screen.getByRole("heading"));
    await flush();
    expect(onDismissed).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Dismiss" }).focus();
    await userEvent.keyboard("{Enter}");
    await flush();
    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it("fades the item out with reduced motion", async () => {
    const calls = recordAnimations();
    const onDismissed = vi.fn();
    render(
      <MotionConfig reducedMotion="always">
        <Notice onDismissed={onDismissed} />
      </MotionConfig>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await flush();
    expect(calls.map((call) => call.keyframes)).toEqual([[{ opacity: 1 }, { opacity: 0 }]]);
    expect(onDismissed).toHaveBeenCalledTimes(1);
  });
});
