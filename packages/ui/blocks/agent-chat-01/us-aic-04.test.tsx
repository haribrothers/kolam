import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { primitiveNames, renderWith } from "../../test/ai-blocks";
import type { ChatMessage } from "../ai-message/chat-types";
import { chipLines } from "../ai-suggestion/ai-suggestion";
import { AgentChat01 } from "./agent-chat-01";
import { agentChatSample } from "./sample-data";

const field = () => screen.getByRole("textbox", { name: "Message" });

describe.each(primitiveNames)(
  "US-AIC-04 Offer result cards, follow-up suggestions and checkpoints (%s)",
  (name) => {
    it("shows the result with a thumbnail, its title and what changed, and opens it", async () => {
      const user = userEvent.setup();
      const onOpen = vi.fn();
      const messages: ChatMessage[] = [
        {
          id: "a",
          role: "assistant",
          parts: [
            {
              type: "artifact",
              title: "Customers page",
              subtitle: "Preview · 3 files changed",
              onOpen,
            },
          ],
        },
      ];
      const { container } = renderWith(name, <AgentChat01 messages={messages} />);
      const card = container.querySelector("[data-artifact]") as HTMLElement;
      expect(card).toHaveTextContent("Customers pagePreview · 3 files changed");
      expect(card.querySelector("[data-slot=item-media]")?.firstElementChild).not.toBeNull();
      const open = within(card).getByRole("button", { name: "Open Customers page" });
      expect(open).toHaveTextContent(/^Open$/);
      expect(open).toHaveClass("text-accent-text");
      await user.click(open);
      expect(onOpen).toHaveBeenCalledOnce();
    });

    it("offers the follow-ups over the prompt, so Tab reaches them first", () => {
      renderWith(name, <AgentChat01 />);
      const list = screen.getByRole("list", { name: "Follow-ups" });
      expect(
        within(list)
          .getAllByRole("button")
          .map((chip) => chip.textContent),
      ).toEqual(["Add a delete confirmation", "Make it work on phones", "Show the diff"]);
      expect(list.compareDocumentPosition(field()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("sends a follow-up's text alone and hides the chips", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 onSend={onSend} />);
      await user.click(screen.getByRole("button", { name: "Add a delete confirmation" }));
      expect(onSend).toHaveBeenCalledWith({ text: "Add a delete confirmation" });
      expect(screen.queryByRole("list", { name: "Follow-ups" })).toBeNull();
    });

    it("offers none while a reply streams", () => {
      renderWith(name, <AgentChat01 status="streaming" />);
      expect(screen.queryByRole("list", { name: "Follow-ups" })).toBeNull();
    });

    it("restores a checkpoint only once Restore files is confirmed", async () => {
      const user = userEvent.setup();
      const onRestoreCheckpoint = vi.fn();
      renderWith(name, <AgentChat01 onRestoreCheckpoint={onRestoreCheckpoint} />);
      expect(
        screen.getByRole("separator", { name: "Checkpoint · before 3 files changed" }),
      ).toBeInTheDocument();
      const restore = screen.getByRole("button", { name: "Restore" });
      await user.click(restore);
      const dialog = await screen.findByRole("alertdialog");
      expect(dialog).toHaveTextContent("The conversation stays.");
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(onRestoreCheckpoint).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Restore" }));
      await user.click(await screen.findByRole("button", { name: "Restore files" }));
      expect(onRestoreCheckpoint).toHaveBeenCalledExactlyOnceWith("before-customers");
    });

    it("starts an empty chat with a heading and ways to begin, which send their text", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 messages={[]} chatId="new" onSend={onSend} />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("New chat");
      expect(
        screen.getByRole("heading", { level: 2, name: agentChatSample.empty.heading }),
      ).toBeVisible();
      await user.click(screen.getByRole("button", { name: /^Fix dark mode contrast/ }));
      expect(onSend).toHaveBeenCalledWith({ text: "Fix dark mode contrast" });
    });
  },
);

describe("US-AIC-04 chip rows", () => {
  it.each([
    [[100, 100, 100], 320, 1],
    [[100, 100, 100], 315, 2],
    [[200, 200, 200], 320, 3],
    [[400], 320, 1],
    [[], 320, 1],
  ])("fits chips %j in a row of %i px on %i lines", (widths, room, lines) => {
    expect(chipLines(widths, room)).toBe(lines);
  });
});
