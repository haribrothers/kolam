import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiContext } from "../ai-context/ai-context";
import { contextSample } from "../ai-context/sample-data";
import { AiModelSelector } from "../ai-model-selector/ai-model-selector";
import { AiPromptInput } from "./ai-prompt-input";
import { promptSample } from "./sample-data";

const field = () => document.querySelector("textarea") as HTMLTextAreaElement;

describe.each(primitiveNames)(
  "US-AIC-31 Write prompts with files, a model choice and context use (%s)",
  (name) => {
    it("shows the attachment, the text, the controls, the context ring before Send and the note", async () => {
      const { container } = renderWith(
        name,
        <AiPromptInput onSubmit={() => {}} context={contextSample} model={{}} />,
      );
      const attachments = screen.getByRole("list", { name: "Attachments" });
      expect(within(attachments).getByText("launch-notes.md")).toBeVisible();
      expect(within(attachments).getByText("Markdown · 6 KB")).toBeVisible();
      expect(field().value).toMatch(/^Turn these into a short launch post/);
      const ring = screen.getByRole("button", { name: "62% of context used" });
      expect(ring).toHaveTextContent("62%");
      const send = screen.getByRole("button", { name: "Send message" });
      expect(ring.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(
        screen.getByText(
          "Acme Assistant can make mistakes. Check what it changes before you ship.",
        ),
      ).toBeVisible();
      await expectNoAxeIssues(container);
    });

    it("reads the model and the effort on the closed trigger", () => {
      renderWith(name, <AiModelSelector onEffortChange={() => {}} />);
      expect(
        screen.getByRole("button", { name: "Model: [MODEL NAME] · Balanced" }),
      ).toHaveTextContent("[MODEL NAME] · Balanced");
    });

    it("lists the models with a line each and the current one checked, then How hard it thinks", async () => {
      const user = userEvent.setup();
      renderWith(name, <AiModelSelector onEffortChange={() => {}} />);
      await user.click(screen.getByRole("button", { name: /^Model:/ }));
      const menu = await screen.findByRole("menu");
      const group = within(menu).getByRole("group", { name: "Model" });
      const options = within(group).getAllByRole("menuitemradio");
      expect(options.map((option) => option.textContent)).toEqual([
        "[MODEL NAME]Best for most work",
        "[FAST MODEL]Quick answers to short questions",
        "[LARGE MODEL]Long, careful work on hard problems",
      ]);
      expect(options[0]).toHaveAttribute("aria-checked", "true");
      expect(within(menu).getByRole("separator")).toBeInTheDocument();
      const effort = within(menu).getByRole("group", { name: "How hard it thinks" });
      expect(
        within(effort)
          .getAllByRole("radio")
          .map((radio) => radio.textContent),
      ).toEqual(["Quick", "Balanced", "Thorough"]);
    });

    it("picks a model with Enter and closes the menu", async () => {
      const user = userEvent.setup();
      const onModelChange = vi.fn();
      renderWith(name, <AiModelSelector onModelChange={onModelChange} />);
      await user.click(screen.getByRole("button", { name: /^Model:/ }));
      const fast = await screen.findByRole("menuitemradio", { name: /\[FAST MODEL\]/ });
      act(() => fast.focus());
      await user.keyboard("{Enter}");
      expect(onModelChange).toHaveBeenCalledWith("fast");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });

    it("moves the effort with Right", async () => {
      const user = userEvent.setup();
      const onEffortChange = vi.fn();
      renderWith(name, <AiModelSelector onEffortChange={onEffortChange} />);
      await user.click(screen.getByRole("button", { name: /^Model:/ }));
      const balanced = await screen.findByRole("radio", { name: "Balanced" });
      act(() => balanced.focus());
      await user.keyboard("{ArrowRight}");
      expect(onEffortChange).toHaveBeenCalledWith("thorough");
      expect(screen.getByRole("menu")).toBeInTheDocument();
    });

    it("hides the effort group without onEffortChange", async () => {
      const user = userEvent.setup();
      renderWith(name, <AiModelSelector />);
      expect(screen.getByRole("button", { name: "Model: [MODEL NAME]" })).toBeVisible();
      await user.click(screen.getByRole("button", { name: /^Model:/ }));
      await screen.findByRole("menu");
      expect(screen.queryByRole("group", { name: "How hard it thinks" })).toBeNull();
    });

    it("opens the context window with the bar and the split, and the note with a warning icon", async () => {
      const user = userEvent.setup();
      renderWith(name, <AiContext />);
      await user.click(screen.getByRole("button", { name: "62% of context used" }));
      const meter = await screen.findByRole("meter", { name: "Context window" });
      expect(meter).toHaveAttribute("aria-valuenow", "124000");
      expect(meter).toHaveAttribute("aria-valuemax", "200000");
      expect(screen.getByText("124k of 200k tokens")).toBeVisible();
      for (const [label, tokens] of [
        ["Messages", "71k"],
        ["Files", "38k"],
        ["Tool results", "15k"],
      ]) {
        const term = screen.getByText(label as string);
        expect(term.closest("div")).toHaveTextContent(`${label}${tokens}`);
      }
      const note = screen.getByText("Over 80%, earlier messages are summarised to make room.");
      const row = note.parentElement as HTMLElement;
      expect(row.querySelector("svg")).not.toBeNull();
      expect(row.className).toContain("text-warning-text");
    });

    it("dictates: Dictate turns into Stop dictating and back, telling the app each time", () => {
      const onVoice = vi.fn();
      renderWith(name, <AiPromptInput onVoice={onVoice} voiceLevel={0.5} />);
      const mic = screen.getByRole("button", { name: "Dictate" });
      const send = screen.getByRole("button", { name: "Send message" });
      expect(mic.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      fireEvent.click(mic);
      expect(onVoice).toHaveBeenLastCalledWith({ state: "start" });
      const stop = screen.getByRole("button", { name: "Stop dictating" });
      expect(stop).toHaveAttribute("data-dictating");
      fireEvent.click(stop);
      expect(onVoice).toHaveBeenLastCalledWith({ state: "stop" });
      expect(screen.getByRole("button", { name: "Dictate" })).toBeVisible();
    });

    it("offers mentions after @, inserts one with Enter, removes it with one Backspace and sends it", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      renderWith(
        name,
        <AiPromptInput onSubmit={onSubmit} attachments={[]} mentions={promptSample.mentions} />,
      );
      const input = screen.getByRole("textbox") as HTMLTextAreaElement;
      expect(input).toHaveAttribute("aria-autocomplete", "list");
      await user.clear(input);
      await user.type(input, "Ask @as");
      const list = screen.getByRole("listbox", { name: "Mention" });
      const asha = within(list).getByRole("option", { name: "Asha Rao" });
      expect(asha).toHaveAttribute("aria-selected", "true");
      expect(input).toHaveAttribute("aria-activedescendant", asha.id);
      await user.keyboard("{Enter}");
      expect(input.value).toBe("Ask @Asha Rao ");
      expect(screen.queryByRole("listbox")).toBeNull();
      // One Backspace takes the whole chip and the space after it.
      await user.keyboard("{Backspace}");
      expect(input.value).toBe("Ask ");
      await user.type(input, "@rav");
      await user.keyboard("{Tab}");
      expect(input.value).toBe("Ask @Ravi K ");
      await user.keyboard("{Enter}");
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          mentions: [expect.objectContaining({ id: "ravi", label: "Ravi K" })],
        }),
      );
    });
  },
);

describe("US-AIC-31 items", () => {
  it.each(["ai-prompt-input", "ai-model-selector", "ai-context"])(
    "%s lists what it imports in uses",
    async (block) => {
      await expectAiUsesMatchImports(block);
    },
  );
});
