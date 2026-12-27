import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiCheckpoint } from "../ai-checkpoint/ai-checkpoint";
import { AiSuggestion } from "./ai-suggestion";
import { suggestionSamples } from "./sample-data";

describe.each(primitiveNames)(
  "US-AIC-32 Offer suggestions and go back to a checkpoint (%s)",
  (name) => {
    it("shows chips as small pill buttons that wrap", async () => {
      const { container } = renderWith(name, <AiSuggestion variant="chips" />);
      const chips = screen.getAllByRole("button");
      expect(chips.map((chip) => chip.textContent)).toEqual([
        "Summarise this thread",
        "Draft a reply to Asha",
        "List the open questions",
      ]);
      for (const chip of chips) expect(chip.className).toContain("rounded-full");
      expect(screen.getByRole("list").className).toContain("flex-wrap");
      await expectNoAxeIssues(container);
    });

    it("shows cards with a title and a line in two columns", async () => {
      const { container } = renderWith(name, <AiSuggestion variant="cards" />);
      const card = screen.getByRole("button", { name: /Write a release note/ });
      expect(card).toHaveTextContent("Write a release noteFrom the last 10 merged changes");
      expect(screen.getByRole("list").className).toContain("grid-cols-2");
      await expectNoAxeIssues(container);
    });

    it("calls onSelect with the suggestion", () => {
      const onSelect = vi.fn();
      renderWith(name, <AiSuggestion variant="chips" onSelect={onSelect} />);
      fireEvent.click(screen.getByRole("button", { name: "Draft a reply to Asha" }));
      expect(onSelect).toHaveBeenCalledWith(suggestionSamples.chips[1]);
    });

    it("offers an inline completion that Tab accepts and any other key dismisses", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const { container, unmount } = renderWith(
        name,
        <AiSuggestion variant="inline" aria-label="Message" onSelect={onSelect} />,
      );
      const field = screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement;
      const ghost = container.querySelector("[data-slot=ai-suggestion-ghost]") as HTMLElement;
      expect(ghost).toHaveTextContent("for the March release");
      expect(ghost.querySelector(".text-placeholder")).not.toBeNull();
      expect(screen.getByText(/Press Tab to accept/)).toHaveClass("sr-only");
      await expectNoAxeIssues(container);
      field.focus();
      await user.keyboard("{Tab}");
      expect(field.value).toBe("Draft the changelog for the March release");
      expect(onSelect).toHaveBeenCalledWith({ text: " for the March release" });
      unmount();

      const other = vi.fn();
      renderWith(name, <AiSuggestion variant="inline" aria-label="Message" onSelect={other} />);
      const again = screen.getByRole("textbox", { name: "Message" });
      again.focus();
      await user.keyboard("{Escape}");
      expect(screen.queryByText(/Press Tab to accept/)).toBeNull();
      expect(other).not.toHaveBeenCalled();
    });

    it("marks a checkpoint in the thread with a flag and Restore", async () => {
      const { container } = renderWith(name, <AiCheckpoint onRestore={() => {}} />);
      const line = screen.getByRole("separator");
      expect(line).toHaveTextContent("Checkpoint · before 3 files changed");
      expect(line.querySelector("svg")).not.toBeNull();
      expect(screen.getByRole("button", { name: "Restore" })).toBeVisible();
      await expectNoAxeIssues(container);
    });

    it("asks before restoring, says what changes, and gives the id; Cancel returns focus to Restore", async () => {
      const user = userEvent.setup();
      const onRestore = vi.fn();
      renderWith(name, <AiCheckpoint onRestore={onRestore} />);
      const restore = screen.getByRole("button", { name: "Restore" });
      await user.click(restore);
      const dialog = await screen.findByRole("alertdialog", { name: "Restore this checkpoint?" });
      expect(dialog).toHaveTextContent(
        "pricing.tsx, plans.ts and copy.json go back to how they were. The 4 messages after it are kept.",
      );
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      await waitFor(() => expect(restore).toHaveFocus());
      expect(onRestore).not.toHaveBeenCalled();

      await user.click(restore);
      const again = await screen.findByRole("alertdialog");
      await user.click(within(again).getByRole("button", { name: "Restore files" }));
      expect(onRestore).toHaveBeenCalledWith("cp-before-pricing");
    });
  },
);

describe("US-AIC-32 items", () => {
  it.each(["ai-suggestion", "ai-checkpoint"])("%s lists what it imports in uses", async (block) => {
    await expectAiUsesMatchImports(block);
  });
});
