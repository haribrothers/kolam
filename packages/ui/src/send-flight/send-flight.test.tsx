import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { SendFlight } from ".";

/** A send the test settles when it likes. */
function deferred() {
  let settle: { resolve: () => void; reject: () => void } = { resolve() {}, reject() {} };
  const promise = new Promise<void>((resolve, reject) => {
    settle = { resolve, reject: () => reject(new Error("offline")) };
  });
  return { promise, ...settle };
}

const flush = () => act(async () => {});

describe("US-MOT-63 SendFlight", () => {
  it("is a button named Send, busy while it sends, then named Sent", async () => {
    const send = deferred();
    const { container } = render(<SendFlight onSend={() => send.promise} />);
    const button = screen.getByRole("button", { name: "Send" });
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.click(button);
    await flush();
    expect(button).toHaveAttribute("aria-busy", "true");
    send.resolve();
    await flush();
    expect(screen.getByRole("button", { name: /Sent/ })).toBe(button);
    expect(button).not.toHaveAttribute("aria-busy");
    expect(button.querySelector("[aria-live=polite]")).toHaveTextContent("Sent");
  });

  it("shows Retry when the send rejects, and sends again from it", async () => {
    let calls = 0;
    const onSend = vi.fn(() => (++calls === 1 ? Promise.reject(new Error("offline")) : undefined));
    render(<SendFlight onSend={onSend} />);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await flush();
    const retry = screen.getByRole("button", { name: /Retry/ });
    expect(retry).toHaveAttribute("data-send-flight", "failed");
    fireEvent.click(retry);
    await flush();
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: /Sent/ })).toBeInTheDocument();
  });

  it("sends once however many times it is pressed while the plane is out", async () => {
    const send = deferred();
    const onSend = vi.fn(() => send.promise);
    render(<SendFlight onSend={onSend} />);
    const button = screen.getByRole("button", { name: "Send" });
    fireEvent.click(button);
    fireEvent.click(button);
    await flush();
    fireEvent.click(button);
    send.resolve();
    await flush();
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("folds into a paper plane and flies off, hidden from screen readers", async () => {
    const calls: Keyframe[][] = [];
    Element.prototype.animate = function (keyframes: Keyframe[]) {
      calls.push(keyframes);
      return { cancel() {}, finished: Promise.resolve() } as unknown as Animation;
    } as never;
    Element.prototype.getAnimations = (() => []) as never;
    render(<SendFlight onSend={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await flush();
    await flush();
    expect(calls[0]?.[1]).toEqual({ clipPath: expect.stringContaining("70% 50%") });
    expect(calls.some((frames) => String(frames.at(-1)?.transform).includes("rotate(-32deg)"))).toBe(
      true,
    );
    // biome-ignore lint/performance/noDelete: jsdom has none of its own to restore.
    delete (Element.prototype as Partial<Element>).animate;
  });

  it("returns to its label after the done label has stayed", async () => {
    vi.useFakeTimers();
    render(<SendFlight hold={1000} />);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await flush();
    expect(screen.getByRole("button", { name: /Sent/ })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("button", { name: /Send/ })).toHaveAttribute(
      "data-send-flight",
      "ready",
    );
    vi.useRealTimers();
  });

  it("shows Sent with a fade and no flight with reduced motion, from the keyboard too", async () => {
    const animate = vi.fn();
    Element.prototype.animate = animate as never;
    render(
      <MotionConfig reducedMotion="always">
        <SendFlight />
      </MotionConfig>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await flush();
    expect(screen.getByRole("button", { name: /Sent/ })).toHaveFocus();
    expect(animate).not.toHaveBeenCalled();
    // biome-ignore lint/performance/noDelete: jsdom has none of its own to restore.
    delete (Element.prototype as Partial<Element>).animate;
  });
});
