import { createEvent, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { primitiveNames, renderWith } from "../../test/ai-blocks";
import { AgentChat01 } from "./agent-chat-01";
import { sizeText } from "./files";

const field = () => screen.getByRole("textbox", { name: "Message" });
const send = () => screen.getByRole("button", { name: "Send message" });
const chips = () => within(screen.getByRole("list", { name: "Attachments" }));

describe.each(primitiveNames)(
  "US-AIC-03 Send messages with context, tools and a model picker (%s)",
  (name) => {
    it("shows the context, the text, Attach files, the tools, the ring, the model and Send in order", () => {
      renderWith(name, <AgentChat01 />);
      expect(chips().getByText("api/customers.ts")).toBeVisible();
      expect(chips().getByText("TypeScript · 3 KB")).toBeVisible();
      expect(field()).toHaveAttribute("placeholder", "Ask for a change, or type / for commands");
      const model = screen.getByRole("button", { name: "Model: [MODEL NAME] · Balanced" });
      expect(model).toHaveTextContent("[MODEL NAME] · Balanced");
      const order = [
        chips().getByRole("button", { name: "Remove api/customers.ts" }),
        field(),
        screen.getByRole("button", { name: "Attach files" }),
        screen.getByRole("button", { name: "Docs search" }),
        screen.getByRole("button", { name: "Web" }),
        screen.getByRole("button", { name: "Context 38% used" }),
        model,
        send(),
      ];
      for (let at = 1; at < order.length; at++) {
        expect(
          (order[at - 1] as Node).compareDocumentPosition(order[at] as Node) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
    });

    it("sends the text, context, tools and model on Enter, then clears; Shift + Enter adds a line", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 onSend={onSend} />);
      await user.type(field(), "Add a header{Shift>}{Enter}{/Shift}that stays");
      expect(field()).toHaveValue("Add a header\nthat stays");
      expect(onSend).not.toHaveBeenCalled();
      await user.keyboard("{Enter}");
      expect(onSend).toHaveBeenCalledWith({
        text: "Add a header\nthat stays",
        context: [{ id: "customers-api", name: "api/customers.ts", detail: "TypeScript · 3 KB" }],
        tools: ["docs"],
        model: "model",
      });
      expect(field()).toHaveValue("");
    });

    it("sends nothing without text, whatever is in the context", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 onSend={onSend} />);
      expect(send()).toBeDisabled();
      await user.type(field(), "  {Enter}");
      expect(send()).toBeDisabled();
      expect(onSend).not.toHaveBeenCalled();
    });

    it("never sends on the Enter that picks a word in an input method", () => {
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 onSend={onSend} />);
      fireEvent.change(field(), { target: { value: "顧客" } });
      const enter = createEvent.keyDown(field(), { key: "Enter", isComposing: true });
      fireEvent(field(), enter);
      expect(onSend).not.toHaveBeenCalled();
    });

    it("turns Send into Stop the reply while a reply streams", async () => {
      const user = userEvent.setup();
      const onStop = vi.fn();
      renderWith(name, <AgentChat01 status="streaming" onStop={onStop} />);
      expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
      await user.click(screen.getByRole("button", { name: "Stop the reply" }));
      expect(onStop).toHaveBeenCalledOnce();
    });

    it("switches a tool on with the accent tint and edge, and sends it", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 defaultTools={[]} onSend={onSend} />);
      const docs = screen.getByRole("button", { name: "Docs search" });
      expect(docs).toHaveAttribute("aria-pressed", "false");
      await user.click(docs);
      expect(docs).toHaveAttribute("aria-pressed", "true");
      expect(docs).toHaveClass("aria-pressed:bg-accent-subtle", "aria-pressed:border-accent");
      await user.type(field(), "Go{Enter}");
      expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ tools: ["docs"] }));
    });

    it("removes a context item and says what is left", async () => {
      const user = userEvent.setup();
      const onContextChange = vi.fn();
      renderWith(name, <AgentChat01 onContextChange={onContextChange} />);
      await user.click(screen.getByRole("button", { name: "Remove api/customers.ts" }));
      expect(onContextChange).toHaveBeenCalledWith([]);
      expect(screen.queryByText("api/customers.ts")).toBeNull();
    });

    it("lists the commands for a / typed first, and Enter puts one in", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 onSend={onSend} />);
      await user.type(field(), "/te");
      const list = screen.getByRole("listbox", { name: "Commands" });
      expect(within(list).getAllByRole("option")).toHaveLength(1);
      await user.keyboard("{Enter}");
      expect(field()).toHaveValue("/tests ");
      expect(onSend).not.toHaveBeenCalled();
    });

    it("reads 38% on the ring, which opens what fills the context", async () => {
      const user = userEvent.setup();
      renderWith(name, <AgentChat01 context={{ used: 76_000, total: 200_000 }} />);
      const ring = screen.getByRole("button", { name: "Context 38% used" });
      expect(ring).toHaveTextContent("38%");
      await user.click(ring);
      expect(await screen.findByRole("meter", { name: "Context window" })).toHaveAttribute(
        "aria-valuenow",
        "76000",
      );
      expect(screen.getByText("76k of 200k tokens")).toBeVisible();
    });

    it("says under the prompt that the assistant can make mistakes, also while a step waits", () => {
      const words = "The assistant can make mistakes. Check changes before you ship them.";
      const { rerender } = renderWith(name, <AgentChat01 />);
      expect(screen.getByText(words)).toBeVisible();
      rerender(<AgentChat01 status="awaiting-approval" />);
      expect(screen.getByText(words)).toBeVisible();
    });

    it("adds pasted files as context, and one that is too big says so and isn't sent", async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      renderWith(name, <AgentChat01 contextItems={undefined} maxFileSize={2048} onSend={onSend} />);
      const small = new File(["a".repeat(1100)], "plans.csv", { type: "text/csv" });
      const big = new File(["a".repeat(4000)], "dump.json", { type: "application/json" });
      fireEvent.paste(field(), { clipboardData: { files: [small, big] } });
      expect(chips().getByText("plans.csv")).toBeVisible();
      expect(chips().getByText("CSV · 1 KB")).toBeVisible();
      expect(chips().getAllByText(/Over 2 KB|over 2 KB/).length).toBeGreaterThan(0);
      await user.type(field(), "Use these{Enter}");
      const sent = onSend.mock.calls[0]?.[0] as { context: { name: string; file?: File }[] };
      expect(sent.context.map((item) => item.name)).toEqual(["api/customers.ts", "plans.csv"]);
      expect(sent.context[1]?.file).toBe(small);
    });

    it("caps the text at 4,000 characters and counts from 3,500", () => {
      renderWith(name, <AgentChat01 />);
      expect(field()).toHaveAttribute("maxlength", "4000");
      fireEvent.change(field(), { target: { value: "a".repeat(3500) } });
      expect(screen.queryByText("3,500 / 4,000")).toBeNull();
      fireEvent.change(field(), { target: { value: "a".repeat(3501) } });
      expect(screen.getByText("3,501 / 4,000")).toBeVisible();
    });
  },
);

describe("US-AIC-03 file sizes", () => {
  it.each([
    [812, "812 B"],
    [3072, "3 KB"],
    [2_516_582, "2.4 MB"],
  ])("writes %i bytes as %s", (bytes, words) => {
    expect(sizeText(bytes)).toBe(words);
  });
});
