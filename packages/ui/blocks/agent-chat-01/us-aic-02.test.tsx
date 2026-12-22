import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeIssues, liveTexts, primitiveNames, renderWith } from "../../test/ai-blocks";
import type { ChatMessage, Part, ToolCallPart } from "../ai-message/chat-types";
import { AgentChat01 } from "./agent-chat-01";
import { agentChatSample } from "./sample-data";

const reply = (...parts: Part[]): ChatMessage[] => [
  agentChatSample.messages[0] as ChatMessage,
  { id: "a", role: "assistant", runId: "r", parts },
];
const call = (id: string, more: Partial<ToolCallPart> = {}): ToolCallPart => ({
  type: "tool-call",
  id,
  tool: "run_checks",
  label: `Step ${id}`,
  status: "succeeded",
  ...more,
});
const steps = () => within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");
const log = () => screen.getByRole("log");

afterEach(() => vi.restoreAllMocks());

describe.each(primitiveNames)(
  "US-AIC-02 Show streamed reasoning and tool steps in a reply (%s)",
  (name) => {
    it("folds the reasoning to Thought for 6 s, which opens it", async () => {
      const user = userEvent.setup();
      renderWith(name, <AgentChat01 />);
      const line = screen.getByRole("button", { name: "Thought for 6 s" });
      expect(line).toHaveAttribute("aria-expanded", "false");
      await user.click(line);
      expect(line).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText(/The dashboard already has a shell/)).toBeVisible();
    });

    it("reads Thinking with a shimmer while the reasoning streams, still under reduced motion", () => {
      renderWith(
        name,
        <AgentChat01
          status="streaming"
          messages={reply({ type: "reasoning", text: "The dashboard already" })}
        />,
      );
      const shimmer = screen.getByText("Thinking");
      expect(shimmer).toHaveAttribute("data-slot", "text-shimmer");
      expect(shimmer.className).toContain("motion-reduce:animate-none");
    });

    it("shows the four steps with their label, detail, time and Done", async () => {
      const { container } = renderWith(name, <AgentChat01 />);
      const rows = steps().map((row) => row.textContent?.replace(/, /g, " | "));
      const expected = [
        ["Searched the Kolam registry · data table filters export · 3 results", "0.4 s"],
        ["Ran npx kolam add data-table-01 · Added 2 components", "4.2 s"],
        ["Edited 3 files · page.tsx | columns.tsx | api.ts · +184 −2", "2.1 s"],
        ["Ran the type check", "3.0 s"],
      ];
      expect(rows).toHaveLength(4);
      for (const [index, [words, time]] of expected.entries()) {
        expect(rows[index]).toContain(words);
        expect(rows[index]).toContain(time);
        expect(rows[index]).toContain("Done");
        expect(steps()[index]?.querySelector("[data-slot=trace-icon] svg")).not.toBeNull();
      }
      await expectNoAxeIssues(container);
    });

    it("opens a step with Enter to its input and output", async () => {
      const user = userEvent.setup();
      renderWith(name, <AgentChat01 />);
      const row = screen.getByRole("button", { name: /Searched the Kolam registry/ });
      act(() => row.focus());
      await user.keyboard("{Enter}");
      expect(row).toHaveAttribute("aria-expanded", "true");
      const step = steps()[0] as HTMLElement;
      await waitFor(() => expect(step.querySelectorAll("[data-slot=code-block]")).toHaveLength(2));
      expect(step.querySelector("[data-slot=trace-input]")).toHaveTextContent(
        "data table filters export",
      );
      expect(step.querySelector("[data-slot=trace-output]")).toHaveTextContent("table-facets");
    });

    it("shows Running with a spinner that waits its turn, and says the step once", () => {
      renderWith(
        name,
        <AgentChat01
          status="streaming"
          messages={reply(call("one"), call("two", { status: "running", detail: "api.ts" }))}
        />,
      );
      const row = steps()[1] as HTMLElement;
      expect(row).toHaveTextContent("Running");
      expect(row.querySelector("[data-slot=spinner]")).not.toBeNull();
      expect(screen.getByRole("list", { name: "Steps" }).className).toMatch(
        /delay-\[calc\(var\(--duration-base\)\*1\.5\)\]/,
      );
      expect(liveTexts()).toContain("Step two: api.ts");
    });

    it("shows Failed in the danger colour and Skipped on the steps after it", () => {
      renderWith(
        name,
        <AgentChat01
          messages={reply(
            call("one"),
            call("two", { status: "failed" }),
            call("three", { status: "pending" }),
            call("four", { status: "pending" }),
          )}
        />,
      );
      const [, failed, ...later] = steps() as HTMLElement[];
      const status = failed?.querySelector("[data-slot=trace-status]");
      expect(status).toHaveTextContent("Failed");
      expect(status).toHaveClass("text-danger-text");
      expect(later).toHaveLength(2);
      for (const row of later) expect(row).toHaveTextContent("Skipped");
    });

    it("counts what is new for a reader who has scrolled up", () => {
      const first = reply({ type: "text", text: "One" });
      const { rerender } = renderWith(name, <AgentChat01 messages={first} status="streaming" />);
      const viewport = log();
      Object.defineProperties(viewport, {
        scrollHeight: { configurable: true, value: 2000 },
        clientHeight: { configurable: true, value: 400 },
      });
      viewport.scrollTop = 300;
      fireEvent.scroll(viewport);
      expect(screen.getByRole("button", { name: "Jump to latest" })).toBeVisible();
      const last = first.at(-1) as ChatMessage;
      const grown = [
        first[0] as ChatMessage,
        { ...last, parts: [{ type: "text" as const, text: "One two" }] },
        { id: "b", role: "assistant" as const, parts: [{ type: "text" as const, text: "Three" }] },
      ];
      rerender(<AgentChat01 messages={grown} status="streaming" />);
      expect(screen.getByRole("button", { name: "2 new messages" })).toBeVisible();
      expect(viewport.scrollTop).toBe(300);
    });

    it("says Reply ready once, when the reply is complete, and never its words", () => {
      const at = (text: string) => reply({ type: "text", text });
      const { rerender } = renderWith(
        name,
        <AgentChat01 messages={at("I added")} status="streaming" />,
      );
      rerender(<AgentChat01 messages={at("I added the table")} status="streaming" />);
      expect(liveTexts().join(" ")).not.toMatch(/I added|Reply ready/);
      rerender(<AgentChat01 messages={at("I added the table")} status="ready" />);
      expect(liveTexts().filter((text) => text === "Reply ready")).toHaveLength(1);
      expect(liveTexts().join(" ")).not.toContain("I added");
    });

    it("ends a failed reply with The assistant stopped. and Try again, and doesn't call it ready", async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      const messages = reply({ type: "text", text: "I started on" });
      const { rerender } = renderWith(
        name,
        <AgentChat01 messages={messages} status="streaming" onRetry={onRetry} />,
      );
      rerender(<AgentChat01 messages={messages} status="error" onRetry={onRetry} />);
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("The assistant stopped.");
      expect(alert).toHaveClass("text-danger-text");
      expect(liveTexts()).not.toContain("Reply ready");
      await user.click(screen.getByRole("button", { name: "Try again" }));
      expect(onRetry).toHaveBeenCalledOnce();
    });

    it("shows raw HTML as text and makes no element of it", () => {
      renderWith(
        name,
        <AgentChat01
          messages={reply({ type: "text", text: 'Look: <img src=x onerror="alert(1)"> done' })}
        />,
      );
      expect(log()).toHaveTextContent('<img src=x onerror="alert(1)">');
      expect(log().querySelector("img")).toBeNull();
    });

    it("shows a javascript: link as its words alone", () => {
      renderWith(
        name,
        <AgentChat01
          messages={reply({ type: "text", text: "See [the docs](javascript:alert(1)) now" })}
        />,
      );
      expect(log()).toHaveTextContent("the docs");
      expect(within(log()).queryByRole("link")).toBeNull();
    });

    it("shows a remote image as a link, and as an image only when allowImage says so", () => {
      const url = "https://evil.example/x.png?d=1";
      const messages = reply({ type: "text", text: `Here: ![chart](${url})` });
      const { rerender } = renderWith(name, <AgentChat01 messages={messages} />);
      const link = within(log()).getByRole("link", { name: "chart" });
      expect(link).toHaveAttribute("href", url);
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(log().querySelector("img")).toBeNull();
      const allowImage = vi.fn(() => true);
      rerender(<AgentChat01 messages={messages} allowImage={allowImage} />);
      expect(allowImage).toHaveBeenCalledWith(url);
      expect(within(log()).getByRole("img", { name: "chart" })).toHaveAttribute("src", url);
    });

    it("names a step without a label after its tool, and skips a part it doesn't know with a warning", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      renderWith(
        name,
        <AgentChat01
          messages={reply(
            call("one", { label: undefined }),
            { type: `hologram-${name}` } as unknown as Part,
            { type: "text", text: "Still here." },
          )}
        />,
      );
      expect(steps()[0]).toHaveTextContent("run_checks");
      expect(screen.getByText("Still here.")).toBeVisible();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(`hologram-${name}`));
    });

    it("asks under a step that needs an OK, holds the prompt, and moves focus to the thread once answered", async () => {
      const user = userEvent.setup();
      const onDecision = vi.fn();
      const { container } = renderWith(
        name,
        <AgentChat01
          status="awaiting-approval"
          onDecision={onDecision}
          messages={reply(
            call("write", {
              label: "Write 2 files",
              tool: "write_files",
              status: "awaiting-approval",
              input: { path: "page.tsx" },
            }),
          )}
        />,
      );
      const gate = screen.getByRole("alertdialog", { name: "Write 2 files?" });
      expect(gate).toHaveTextContent("page.tsx");
      expect(steps()[0]).toHaveTextContent("Waiting");
      expect(liveTexts()).toContain("Write 2 files, needs your OK");
      const prompt = screen.getByRole("textbox", { name: "Message" });
      expect(prompt).toBeDisabled();
      expect(prompt).toHaveAttribute("placeholder", "Answer the approval request first.");
      expect(screen.queryByRole("button", { name: "Copy reply" })).toBeNull();
      await expectNoAxeIssues(container);
      await user.click(within(gate).getByRole("button", { name: "Deny" }));
      expect(onDecision).toHaveBeenCalledWith("write", "deny");
      expect(log()).toHaveFocus();
      for (const button of within(gate).getAllByRole("button")) expect(button).toBeDisabled();
    });
  },
);
