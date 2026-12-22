import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeIssues, primitiveNames, renderWith } from "../../test/ai-blocks";
import type { ChatMessage } from "../ai-message/chat-types";
import { AgentChat01 } from "./agent-chat-01";
import { agentChatSample } from "./sample-data";

const before = Object.getOwnPropertyDescriptor(window, "matchMedia");

/** A window under 768 px, for the queries that ask about its width. */
beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (media: string) => ({
      matches: media.includes("width <"),
      media,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});
afterEach(() => {
  if (before) Object.defineProperty(window, "matchMedia", before);
  else Reflect.deleteProperty(window, "matchMedia");
});

describe.each(primitiveNames)("US-AIC-05 Use the agent chat on a phone (%s)", (name) => {
  it("shows Open chats, the title and New chat in the header, and no chats beside it", async () => {
    const { container } = renderWith(name, <AgentChat01 onShare={() => {}} />);
    const header = container.querySelector("header") as HTMLElement;
    expect(
      within(header)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Open chats", "New chat"]);
    expect(within(header).getByRole("heading")).toHaveTextContent("Build a customers page");
    expect(screen.queryByRole("link", { name: "Fix dark mode contrast" })).toBeNull();
    await expectNoAxeIssues(container);
  });

  it("opens the chats in a panel from the left, which closes once one is picked", async () => {
    const user = userEvent.setup();
    const onSelectChat = vi.fn();
    renderWith(name, <AgentChat01 onSelectChat={onSelectChat} />);
    await user.click(screen.getByRole("button", { name: "Open chats" }));
    const panel = await screen.findByRole("dialog", { name: "Acme Assistant" });
    expect(panel).toHaveClass("inset-y-0", "left-0");
    await user.click(within(panel).getByRole("link", { name: "Turmeric theme ideas" }));
    expect(onSelectChat).toHaveBeenCalledWith("turmeric");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("leaves the focus in the prompt after New chat in the panel", async () => {
    const user = userEvent.setup();
    const onNewChat = vi.fn();
    renderWith(name, <AgentChat01 onNewChat={onNewChat} />);
    await user.click(screen.getByRole("button", { name: "Open chats" }));
    const panel = await screen.findByRole("dialog");
    await user.click(within(panel).getByRole("button", { name: "New chat" }));
    expect(onNewChat).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus());
  });

  it("folds the steps to one line that opens them in place", async () => {
    const user = userEvent.setup();
    const messages: ChatMessage[] = [
      {
        id: "a",
        role: "assistant",
        parts: (agentChatSample.messages[1]?.parts ?? [])
          .filter((part) => part.type === "tool-call")
          .slice(0, 3),
      },
    ];
    renderWith(name, <AgentChat01 messages={messages} />);
    const line = screen.getByRole("button", { name: "3 steps · Done" });
    expect(line).toHaveAttribute("aria-expanded", "false");
    await user.click(line);
    expect(line).toHaveAttribute("aria-expanded", "true");
    expect(
      within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem"),
    ).toHaveLength(3);
  });

  it.each([
    ["running", "Running"],
    ["failed", "Failed"],
    ["awaiting-approval", "Needs your OK"],
  ] as const)("says on the folded line when a step is %s", (status, word) => {
    renderWith(
      name,
      <AgentChat01
        messages={[
          {
            id: "a",
            role: "assistant",
            parts: [{ type: "tool-call", id: "one", tool: "run", label: "Run it", status }],
          },
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: `1 step · ${word}` })).toBeVisible();
  });

  it("asks in the prompt for an answer first while a step waits for approval", () => {
    renderWith(name, <AgentChat01 status="awaiting-approval" />);
    expect(screen.getByPlaceholderText("Answer the approval request first.")).toBeDisabled();
  });

  it("shows the four actions and reports a rating, pressed", async () => {
    const user = userEvent.setup();
    const onFeedback = vi.fn();
    renderWith(name, <AgentChat01 onFeedback={onFeedback} onRetry={() => {}} />);
    const good = screen.getByRole("button", { name: "Good reply" });
    const row = good.closest("[data-slot=message-actions]") as HTMLElement;
    expect(row).not.toHaveClass("opacity-0");
    expect(
      within(row)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Copy reply", "Good reply", "Bad reply", "Try again"]);
    await user.click(good);
    expect(onFeedback).toHaveBeenCalledWith("customers-2", "good");
    expect(good).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the follow-ups on one row that scrolls sideways", () => {
    renderWith(name, <AgentChat01 />);
    const list = screen.getByRole("list", { name: "Follow-ups" });
    expect(list).toHaveAttribute("data-scrolls");
    expect(list).toHaveClass("overflow-x-auto");
    expect(list).not.toHaveClass("flex-wrap");
  });

  it("shows a prompt with a plus, Message and a round Send, over the screen's safe area", () => {
    const { container } = renderWith(name, <AgentChat01 />);
    const field = screen.getByRole("textbox", { name: "Message" });
    expect(field).toHaveAttribute("placeholder", "Message");
    const attach = screen.getByRole("button", { name: "Attach files" });
    const send = screen.getByRole("button", { name: "Send message" });
    expect(attach.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(field.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(send).toHaveClass("rounded-full!");
    expect(screen.queryByRole("button", { name: "Docs search" })).toBeNull();
    expect(container.querySelector("footer")?.className).toContain("safe-area-inset-bottom");
  });

  it("makes room for the on-screen keyboard while it is up", async () => {
    const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, scale: 1 });
    vi.stubGlobal("visualViewport", viewport);
    const { container } = renderWith(name, <AgentChat01 />);
    const root = container.querySelector("[data-slot=agent-chat-01]") as HTMLElement;
    expect(root.style.getPropertyValue("--shell-height")).toBe("");
    viewport.height = window.innerHeight - 300;
    viewport.dispatchEvent(new Event("resize"));
    await waitFor(() =>
      expect(root.style.getPropertyValue("--shell-height")).toBe(`${window.innerHeight - 300}px`),
    );
    vi.unstubAllGlobals();
  });
});
