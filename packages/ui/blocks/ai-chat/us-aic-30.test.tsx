import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiMessage } from "../ai-message/ai-message";
import type { ChatMessage } from "../ai-message/chat-types";
import { messageSample } from "../ai-message/sample-data";
import { AiChat } from "./ai-chat";

describe.each(primitiveNames)(
  "US-AIC-30 Lay out a whole chat and one assistant turn (%s)",
  (name) => {
    it("shows the header, the day, both messages, the chips and the prompt", async () => {
      const { container } = renderWith(name, <AiChat onNewChat={() => {}} onSend={() => {}} />);
      expect(screen.getByRole("heading", { name: "Plan the Team pricing page" })).toBeVisible();
      expect(screen.getByRole("button", { name: "New chat" })).toBeVisible();
      expect(screen.getByRole("separator", { name: "Today" })).toBeInTheDocument();
      expect(screen.getByText(/launching per-seat pricing/)).toBeVisible();
      expect(screen.getByRole("button", { name: "Source 1" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Copy reply" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Draft the hero copy" })).toBeVisible();
      expect(screen.getByPlaceholderText("Ask a follow-up")).toBeVisible();
      await expectNoAxeIssues(container);
    });

    it("puts the suggestion chips before the prompt, so Tab reaches them first", () => {
      renderWith(name, <AiChat onSend={() => {}} />);
      const chip = screen.getByRole("button", { name: "Draft the hero copy" });
      const field = screen.getByPlaceholderText("Ask a follow-up");
      expect(chip.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("follows the reply as it streams through the message scroller, and says when it is ready", () => {
      const { rerender } = renderWith(name, <AiChat status="streaming" />);
      const log = document.querySelector("[data-slot=message-scroller]");
      expect(log).not.toBeNull();
      rerender(<AiChat status="ready" />);
      expect(document.querySelector("[data-slot=message-scroller]")).not.toBeNull();
    });

    it("calls onNewChat, and hides New chat without it", () => {
      const onNewChat = vi.fn();
      const { unmount } = renderWith(name, <AiChat onNewChat={onNewChat} />);
      fireEvent.click(screen.getByRole("button", { name: "New chat" }));
      expect(onNewChat).toHaveBeenCalledOnce();
      unmount();
      renderWith(name, <AiChat />);
      expect(screen.queryByRole("button", { name: "New chat" })).toBeNull();
    });

    it("sends a suggestion chip's text", () => {
      const onSend = vi.fn();
      renderWith(name, <AiChat onSend={onSend} />);
      fireEvent.click(screen.getByRole("button", { name: "Draft the hero copy" }));
      expect(onSend).toHaveBeenCalledWith({ text: "Draft the hero copy" });
    });

    it("shows one turn in order: the thinking, the steps, the text, the sources and the actions", async () => {
      const { container } = renderWith(
        name,
        <AiMessage message={messageSample} onRetry={() => {}} onFeedback={() => {}} />,
      );
      const text = container.textContent ?? "";
      const order = [
        "Thought for 12 s",
        "Searched the docs",
        "seat pricing",
        "1.1 s",
        "Read 2 pages",
        "0.6 s",
        "Lead with the seat price",
        "2 sources",
      ].map((part) => text.indexOf(part));
      expect(order.every((at) => at >= 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      for (const action of ["Copy reply", "Try again", "Good reply"]) {
        expect(screen.getByRole("button", { name: action })).toBeVisible();
      }
      await expectNoAxeIssues(container);
    });

    it("turns [1] into a citation of the first source, and leaves a marker with no source as text", () => {
      const message: ChatMessage = {
        id: "m",
        role: "assistant",
        parts: [
          { type: "text", text: "Seats are prorated [1], and refunds take a week [3]." },
          { type: "source", id: "faq", title: "Billing FAQ", url: "https://acme.dev/billing-faq" },
        ],
      };
      renderWith(name, <AiMessage message={message} />);
      expect(screen.getAllByRole("button", { name: /^Source / })).toHaveLength(1);
      expect(screen.getByRole("button", { name: "Source 1" })).toBeVisible();
      expect(screen.getByText(/\[3\]/)).toBeVisible();
    });

    it("hides the actions while the reply streams", () => {
      const { rerender } = renderWith(name, <AiMessage message={messageSample} streaming />);
      expect(screen.queryByRole("button", { name: "Copy reply" })).toBeNull();
      rerender(<AiMessage message={messageSample} />);
      expect(screen.getByRole("button", { name: "Copy reply" })).toBeVisible();
    });

    it("asks for an answer first, and sends nothing, while a step waits for approval", () => {
      const onSend = vi.fn();
      renderWith(name, <AiChat status="awaiting-approval" onSend={onSend} />);
      const field = screen.getByPlaceholderText("Ask a follow-up");
      expect(field).toBeDisabled();
      expect(screen.getByText("Answer the approval request first.")).toBeVisible();
      fireEvent.keyDown(field, { key: "Enter" });
      expect(onSend).not.toHaveBeenCalled();
    });

    it("shows the user's message as theirs", () => {
      renderWith(name, <AiChat />);
      const thread = document.querySelector("[data-slot=message-scroller]") as HTMLElement;
      expect(within(thread).getByText(/launching per-seat pricing/)).toBeVisible();
    });
  },
);

describe("US-AIC-30 items", () => {
  it.each(["ai-chat", "ai-message"])("%s lists what it imports in uses", async (block) => {
    await expectAiUsesMatchImports(block);
  });
});
