import { eachPrimitive } from "@internal/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { MessageScroller } from ".";
import { MessageScrollerDemo } from "./message-scroller.demo";
import { MessageScrollerHistoryDemo } from "./message-scroller.history.demo";
import { MessageScrollerStates } from "./message-scroller.states";
import { jumpLabel } from "./styles";

/**
 * jsdom lays nothing out, so the log's scroll box comes from here: messages are 100 px tall, the
 * loader 40 px, and the view 400 px high.
 */
const layout = { scrollHeight: 2000, clientHeight: 400, top: 0 };
const isLog = (el: Element) => el.getAttribute("role") === "log";
const inContent = (el: Element) =>
  el.parentElement?.getAttribute("data-slot") === "message-scroller-content";

beforeEach(() => {
  Object.assign(layout, { scrollHeight: 2000, clientHeight: 400, top: 0 });
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return isLog(this) ? layout.scrollHeight : 0;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
    return isLog(this) ? layout.clientHeight : 0;
  });
  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(function (this: Element) {
    return isLog(this) ? layout.top : 0;
  });
  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(function (
    this: Element,
    value: number,
  ) {
    if (isLog(this)) {
      layout.top = Math.max(0, Math.min(value, layout.scrollHeight - layout.clientHeight));
    }
  });
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (!inContent(this)) return 0;
    let top = 16;
    for (let node = this.previousElementSibling; node; node = node.previousElementSibling) {
      top += node.hasAttribute("data-scroller-part") ? 40 : 100;
    }
    return top;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return inContent(this) ? 100 : 0;
  });
});
afterEach(() => vi.restoreAllMocks());

const items = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => (
    <p key={from + i} data-testid={`m${from + i}`}>
      Message {from + i}
    </p>
  ));
const log = () => screen.getByRole("log");
/** The reader scrolls the view to `top`. */
const scrollTo = (top: number) => {
  layout.top = top;
  fireEvent.scroll(log());
};
const jump = () => document.querySelector<HTMLButtonElement>("[data-scroller-jump]");

describe("US-CMP-48 message scroller labels", () => {
  it("names the jump button by the count of new messages", () => {
    expect(jumpLabel(undefined)).toBe("Jump to latest");
    expect(jumpLabel(0)).toBe("Jump to latest");
    expect(jumpLabel(1)).toBe("1 new message");
    expect(jumpLabel(2)).toBe("2 new messages");
  });
});

// The scroller has no primitive of its own; it runs under both so its demos' parts are covered.
describe.each(eachPrimitive({ "base-ui": MessageScroller, radix: MessageScroller }))(
  "US-CMP-48 MessageScroller (%s)",
  (primitive) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    const renderIn = (ui: ReactNode) => render(wrap(ui));

    it("is a focusable log named Conversation that opens at the newest message", () => {
      renderIn(<MessageScroller>{items(1, 20)}</MessageScroller>);
      const view = log();
      expect(view).toHaveAccessibleName("Conversation");
      expect(view).toHaveAttribute("tabindex", "0");
      // Streamed words are never read out one by one: the log itself is not live.
      expect(view).toHaveAttribute("aria-live", "off");
      expect(layout.top).toBe(1600);
      expect(jump()).toBeNull();
    });

    it("takes its own accessible name", () => {
      renderIn(<MessageScroller aria-label="Team chat">{items(1, 3)}</MessageScroller>);
      expect(screen.getByRole("log", { name: "Team chat" })).toBeInTheDocument();
    });

    it("follows a streaming reply while the reader is at the newest message", () => {
      const { rerender } = renderIn(<MessageScroller streaming>{items(1, 20)}</MessageScroller>);
      expect(layout.top).toBe(1600);
      layout.scrollHeight = 2300;
      rerender(wrap(<MessageScroller streaming>{items(1, 23)}</MessageScroller>));
      expect(layout.top).toBe(1900);
      // Within 32 px of the bottom still counts as at the bottom.
      scrollTo(1880);
      layout.scrollHeight = 2400;
      rerender(wrap(<MessageScroller streaming>{items(1, 24)}</MessageScroller>));
      expect(layout.top).toBe(2000);
    });

    it("stays put when the reader has scrolled up, and shows the new count on a jump button", () => {
      const { rerender } = renderIn(<MessageScroller>{items(1, 20)}</MessageScroller>);
      scrollTo(500);
      layout.scrollHeight = 2200;
      rerender(wrap(<MessageScroller newCount={2}>{items(1, 22)}</MessageScroller>));
      expect(layout.top).toBe(500);
      const button = screen.getByRole("button", { name: "2 new messages" });
      expect(button).toBe(jump());
      expect(button.querySelector("svg")).not.toBeNull();
      expect(button.className).toMatch(/\bbottom-3\b/);
      expect(button).toHaveAttribute("data-float", "");
      expect(button.className).toContain("bg-[var(--float-bg,var(--popover))]");
      expect(button.className).toContain(
        "shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
      );
      expect(button.className).toMatch(/\brounded-full!/);
    });

    it("jumps to the newest message from the button, hides it and keeps focus in the conversation", async () => {
      const user = userEvent.setup();
      renderIn(<MessageScroller newCount={2}>{items(1, 20)}</MessageScroller>);
      scrollTo(300);
      await user.click(screen.getByRole("button", { name: "2 new messages" }));
      expect(layout.top).toBe(1600);
      expect(jump()).toBeNull();
      expect(log()).toHaveFocus();
    });

    it("tells the app when the reader leaves and reaches the bottom, by scrolling or the jump button", async () => {
      const user = userEvent.setup();
      const onAtBottomChange = vi.fn();
      renderIn(
        <MessageScroller newCount={2} onAtBottomChange={onAtBottomChange}>
          {items(1, 20)}
        </MessageScroller>,
      );
      onAtBottomChange.mockClear();
      scrollTo(300);
      expect(onAtBottomChange).toHaveBeenLastCalledWith(false);
      scrollTo(1590);
      expect(onAtBottomChange).toHaveBeenLastCalledWith(true);
      scrollTo(300);
      await user.click(screen.getByRole("button", { name: "2 new messages" }));
      expect(onAtBottomChange).toHaveBeenLastCalledWith(true);
      expect(onAtBottomChange).toHaveBeenCalledTimes(4);
    });

    it("jumps to the newest message with End, and scrolls a page with Page Up and Page Down", async () => {
      const user = userEvent.setup();
      renderIn(<MessageScroller>{items(1, 20)}</MessageScroller>);
      scrollTo(800);
      log().focus();
      await user.keyboard("{PageUp}");
      expect(layout.top).toBe(400);
      await user.keyboard("{PageDown}");
      expect(layout.top).toBe(800);
      fireEvent.scroll(log());
      expect(jump()).not.toBeNull();
      await user.keyboard("{End}");
      expect(layout.top).toBe(1600);
      expect(jump()).toBeNull();
    });

    it("leaves keys alone when they come from a control inside a message", async () => {
      const user = userEvent.setup();
      renderIn(
        <MessageScroller>
          {items(1, 20)}
          <input key="field" aria-label="Edit message" />
        </MessageScroller>,
      );
      scrollTo(800);
      screen.getByRole("textbox", { name: "Edit message" }).focus();
      await user.keyboard("{End}");
      expect(layout.top).toBe(800);
    });

    it("asks for older messages once at the top and shows the loader in a status", () => {
      const onLoadOlder = vi.fn();
      const { rerender } = renderIn(
        <MessageScroller onLoadOlder={onLoadOlder}>{items(6, 25)}</MessageScroller>,
      );
      expect(onLoadOlder).not.toHaveBeenCalled();
      scrollTo(10);
      scrollTo(0);
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
      rerender(
        wrap(
          <MessageScroller onLoadOlder={onLoadOlder} loadingOlder>
            {items(6, 25)}
          </MessageScroller>,
        ),
      );
      const loader = screen.getByRole("status");
      expect(loader).toHaveTextContent("Loading earlier messages");
      expect(loader.parentElement?.firstElementChild).toBe(loader);
      expect(loader.querySelector("[data-slot=spinner]")).not.toBeNull();
    });

    it("keeps the message the reader was looking at in place when older messages arrive", () => {
      layout.scrollHeight = 4000;
      const onLoadOlder = vi.fn();
      const { rerender } = renderIn(
        <MessageScroller onLoadOlder={onLoadOlder}>{items(6, 25)}</MessageScroller>,
      );
      // Message 8 (third) is at the top of the view, 84 px of it above the fold.
      scrollTo(300);
      rerender(
        wrap(
          <MessageScroller onLoadOlder={onLoadOlder} loadingOlder>
            {items(6, 25)}
          </MessageScroller>,
        ),
      );
      // The loader pushed it 40 px down, and the view moved with it.
      expect(layout.top).toBe(340);
      rerender(wrap(<MessageScroller onLoadOlder={onLoadOlder}>{items(1, 25)}</MessageScroller>));
      // Five older messages arrived above it and the loader left: it moved 460 px and so did the view.
      expect(layout.top).toBe(800);
      expect(screen.getByTestId("m8").offsetTop - layout.top).toBe(216 - 300);
    });

    it("shows the loader above the messages to a reader at the top, then keeps their message still", () => {
      layout.scrollHeight = 4000;
      const onLoadOlder = vi.fn();
      const { rerender } = renderIn(
        <MessageScroller onLoadOlder={onLoadOlder}>{items(6, 25)}</MessageScroller>,
      );
      scrollTo(0);
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
      rerender(
        wrap(
          <MessageScroller onLoadOlder={onLoadOlder} loadingOlder>
            {items(6, 25)}
          </MessageScroller>,
        ),
      );
      // The loader shows at the top and pushes message 6 down 40 px.
      expect(layout.top).toBe(0);
      expect(screen.getByTestId("m6").offsetTop).toBe(56);
      rerender(wrap(<MessageScroller onLoadOlder={onLoadOlder}>{items(1, 25)}</MessageScroller>));
      // Five older messages arrived above it: it stays 56 px from the top of the view.
      expect(screen.getByTestId("m6").offsetTop - layout.top).toBe(56);
    });

    it("announces Reply ready once when streaming ends, never the words as they stream", () => {
      const { rerender } = renderIn(<MessageScroller streaming>{items(1, 3)}</MessageScroller>);
      const announcer = document.querySelector(
        "[data-slot=message-scroller-announcer]",
      ) as HTMLElement;
      expect(announcer).toHaveAttribute("aria-live", "polite");
      expect(announcer).toHaveTextContent("");
      rerender(wrap(<MessageScroller streaming>{items(1, 4)}</MessageScroller>));
      expect(announcer).toHaveTextContent("");
      rerender(wrap(<MessageScroller streaming={false}>{items(1, 4)}</MessageScroller>));
      expect(announcer).toHaveTextContent("Reply ready");
      // Nothing more is said until the next reply.
      rerender(wrap(<MessageScroller streaming={false}>{items(1, 5)}</MessageScroller>));
      expect(announcer).toHaveTextContent("Reply ready");
      rerender(wrap(<MessageScroller streaming>{items(1, 6)}</MessageScroller>));
      expect(announcer).toHaveTextContent("");
      rerender(
        wrap(
          <MessageScroller streaming={false} readyAnnouncement="Answer ready">
            {items(1, 6)}
          </MessageScroller>,
        ),
      );
      expect(announcer).toHaveTextContent("Answer ready");
    });

    it("shows the empty slot when there are no messages", () => {
      renderIn(
        <MessageScroller
          empty={
            <>
              <p>No messages yet</p>
              <p>Ask a question to start. The conversation is saved for 30 days.</p>
            </>
          }
        >
          {[]}
        </MessageScroller>,
      );
      const empty = document.querySelector("[data-slot=message-scroller-empty]") as HTMLElement;
      expect(empty).toHaveTextContent("No messages yet");
      expect(empty).toHaveTextContent("Ask a question to start.");
      expect(jump()).toBeNull();
    });

    it("keeps the reader's place even at the bottom with followNewest off, and counts what arrives", () => {
      const { rerender } = renderIn(
        <MessageScroller followNewest={false}>{items(1, 20)}</MessageScroller>,
      );
      expect(layout.top).toBe(1600);
      layout.scrollHeight = 2200;
      rerender(
        wrap(
          <MessageScroller followNewest={false} newCount={2}>
            {items(1, 22)}
          </MessageScroller>,
        ),
      );
      expect(layout.top).toBe(1600);
      fireEvent.scroll(log());
      expect(screen.getByRole("button", { name: "2 new messages" })).toBeInTheDocument();
    });

    it("fades the edge with more content, like the scroll area", () => {
      renderIn(<MessageScroller>{items(1, 20)}</MessageScroller>);
      expect(log().className).toMatch(/data-fade-top:mask-t-from/);
      expect(log().className).toMatch(/data-fade-bottom:mask-b-from/);
    });

    it("has no axe violations on the demos and the states sheet", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        for (const ui of [
          <MessageScrollerDemo key="d" />,
          <MessageScrollerHistoryDemo key="h" />,
          <MessageScrollerStates key="s" />,
        ]) {
          const { container, unmount } = renderIn(ui);
          await act(async () => {
            vi.advanceTimersByTime(50);
          });
          expect((await axe(container)).violations).toEqual([]);
          unmount();
        }
      } finally {
        vi.useRealTimers();
      }
    });
  },
);
