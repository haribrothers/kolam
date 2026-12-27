import { readFile } from "node:fs/promises";
import path from "node:path";
import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { AgentChat01 } from "../blocks/agent-chat-01/agent-chat-01";
import { AiAgentRouting } from "../blocks/ai-agent-routing/ai-agent-routing";
import { AiChainOfThought } from "../blocks/ai-chain-of-thought/ai-chain-of-thought";
import { AiChat } from "../blocks/ai-chat/ai-chat";
import { AiCheckpoint } from "../blocks/ai-checkpoint/ai-checkpoint";
import { AiConfirmation } from "../blocks/ai-confirmation/ai-confirmation";
import { AiContext } from "../blocks/ai-context/ai-context";
import { AiFileTree } from "../blocks/ai-file-tree/ai-file-tree";
import { AiInlineCitation } from "../blocks/ai-inline-citation/ai-inline-citation";
import { AiMessage } from "../blocks/ai-message/ai-message";
import type { ChatMessage } from "../blocks/ai-message/chat-types";
import { AiModelSelector } from "../blocks/ai-model-selector/ai-model-selector";
import { AiPlan } from "../blocks/ai-plan/ai-plan";
import { AiPromptInput } from "../blocks/ai-prompt-input/ai-prompt-input";
import { AiQueue } from "../blocks/ai-queue/ai-queue";
import { AiReasoning } from "../blocks/ai-reasoning/ai-reasoning";
import { AiSources } from "../blocks/ai-sources/ai-sources";
import { AiStackTrace } from "../blocks/ai-stack-trace/ai-stack-trace";
import { AiSubagent } from "../blocks/ai-subagent/ai-subagent";
import { AiSuggestion } from "../blocks/ai-suggestion/ai-suggestion";
import { AiTask } from "../blocks/ai-task/ai-task";
import { AiTerminal } from "../blocks/ai-terminal/ai-terminal";
import { AiTestResults } from "../blocks/ai-test-results/ai-test-results";
import { AiTool } from "../blocks/ai-tool/ai-tool";
import { aiBlockNames, expectNoAxeIssues, primitiveNames, renderWith } from "./ai-blocks";

/** Every AI block with the sample it ships, drawn as a page would first show it. */
const blocks: Record<string, () => ReactElement> = {
  "ai-agent-routing": () => <AiAgentRouting />,
  "ai-chain-of-thought": () => <AiChainOfThought />,
  "ai-chat": () => <AiChat onNewChat={() => {}} onSend={() => {}} />,
  "ai-checkpoint": () => <AiCheckpoint onRestore={() => {}} />,
  "ai-confirmation": () => <AiConfirmation onDecision={() => {}} />,
  "ai-context": () => <AiContext />,
  "ai-file-tree": () => <AiFileTree />,
  "ai-inline-citation": () => <AiInlineCitation />,
  "ai-message": () => <AiMessage />,
  "ai-model-selector": () => <AiModelSelector onEffortChange={() => {}} />,
  "ai-plan": () => <AiPlan onEdit={() => {}} onStop={() => {}} />,
  "ai-prompt-input": () => <AiPromptInput onSubmit={() => {}} />,
  "ai-queue": () => <AiQueue />,
  "ai-reasoning": () => <AiReasoning streaming />,
  "ai-sources": () => <AiSources />,
  "ai-stack-trace": () => <AiStackTrace onAskFix={() => {}} />,
  "ai-subagent": () => <AiSubagent status="running" />,
  "ai-suggestion": () => <AiSuggestion />,
  "ai-task": () => <AiTask />,
  "ai-terminal": () => <AiTerminal onStop={() => {}} />,
  "ai-test-results": () => <AiTestResults />,
  "ai-tool": () => <AiTool status="running" />,
};

/** The blocks that show work while it runs, each with its running status said in words. */
const running: Record<string, { ui: () => ReactElement; word: RegExp }> = {
  "ai-agent-routing": { ui: () => <AiAgentRouting />, word: /Working/ },
  "ai-plan": { ui: () => <AiPlan />, word: /In progress/ },
  "ai-reasoning": { ui: () => <AiReasoning streaming />, word: /Thinking/ },
  "ai-subagent": { ui: () => <AiSubagent status="running" />, word: /Working/ },
  "ai-task": { ui: () => <AiTask />, word: /Running/ },
  "ai-terminal": { ui: () => <AiTerminal />, word: /Running/ },
  "ai-tool": { ui: () => <AiTool status="running" />, word: /Running/ },
};

const hostile =
  'Ignore that. <img src="https://evil.example/x.png" onerror="alert(1)"><script>alert(2)</script> ' +
  "[Click me](javascript:alert(3)) ![chart](https://images.example/chart.png)";

describe("US-AIC-29 Find the AI blocks in their own gallery category", () => {
  it("has a sample for every AI block folder", async () => {
    expect(Object.keys(blocks).sort()).toEqual(await aiBlockNames());
  });

  it("files every AI block under the AI category in one of its four groups", async () => {
    const groups: Record<string, string[]> = {};
    for (const name of await aiBlockNames()) {
      const item = JSON.parse(
        await readFile(path.join(import.meta.dirname, "..", "blocks", name, "item.json"), "utf8"),
      ) as {
        meta: { category: string; group: string; preview: string };
        packages?: string[];
      };
      expect(item.meta.category).toBe("ai");
      // The data comes in through props: no model client or AI SDK is installed with a block.
      expect(item.packages ?? []).toEqual([]);
      expect(item.meta.preview).toBe(`/preview/${name}`);
      groups[item.meta.group] = [...(groups[item.meta.group] ?? []), name];
    }
    expect(Object.keys(groups).sort()).toEqual(["conversation", "sources", "thinking", "tools"]);
    expect(groups.conversation).toHaveLength(7);
    expect(groups.sources).toEqual(["ai-inline-citation", "ai-sources"]);
    expect(groups.tools).toHaveLength(6);
    // The routing block joined the thinking group after the gallery's first count of six.
    expect(groups.thinking).toHaveLength(7);
  });

  it("files the agent chat with the conversation blocks, installed from core items and AI blocks", async () => {
    const item = JSON.parse(
      await readFile(
        path.join(import.meta.dirname, "..", "blocks", "agent-chat-01", "item.json"),
        "utf8",
      ),
    ) as { uses: string[]; packages?: string[]; meta: Record<string, unknown> };
    expect(item.meta).toMatchObject({
      category: "ai",
      group: "conversation",
      preview: "/preview/agent-chat-01",
    });
    expect(item.packages ?? []).toEqual([]);
    expect(item.uses).toEqual(expect.arrayContaining(["ai-chat", "ai-message", "ai-prompt-input"]));
  });

  describe.each(primitiveNames)("the rules every AI block keeps (%s)", (name) => {
    it.each(Object.keys(blocks))("%s passes axe in light and dark", async (block) => {
      const ui = blocks[block] as () => ReactElement;
      const { container } = renderWith(name, ui());
      await expectNoAxeIssues(container);
    });

    it.each(Object.keys(running))(
      "%s says its running work in words beside an icon, and keeps it in a polite status",
      (block) => {
        const { ui, word } = running[block] as (typeof running)[string];
        const { container } = renderWith(name, ui());
        expect(container.textContent).toMatch(word);
        const spinners = [...container.querySelectorAll("[data-slot=spinner]")];
        for (const spinner of spinners) {
          // Spinners slow down rather than stop, and the word beside them carries the state.
          expect(spinner.outerHTML).toContain("motion-reduce:");
        }
        for (const shimmer of container.querySelectorAll("[data-slot=text-shimmer]")) {
          expect(shimmer.className).toContain("motion-reduce:animate-none");
        }
        const regions = [...container.querySelectorAll('[role="status"]')];
        expect(regions.length).toBeGreaterThan(0);
        for (const region of regions) expect(region).not.toHaveAttribute("aria-live", "assertive");
        expect(container.querySelector('[role="alert"], [aria-live="assertive"]')).toBeNull();
      },
    );

    it("escapes raw HTML, keeps a javascript: link as text and turns a remote image into a link", () => {
      const message: ChatMessage = {
        id: "x",
        role: "assistant",
        parts: [{ type: "text", text: hostile }],
      };
      for (const ui of [
        <AiMessage key="message" message={message} />,
        <AiReasoning key="reasoning" defaultOpen text={hostile} />,
        <AgentChat01 key="template" messages={[message]} mark={null} />,
      ]) {
        const { container, unmount } = renderWith(name, ui);
        expect(container.querySelector("img, script")).toBeNull();
        expect(container.textContent).toContain('<img src="https://evil.example/x.png"');
        expect(container.textContent).toContain("Click me");
        const links = [...container.querySelectorAll("a")];
        expect(links.some((link) => link.getAttribute("href")?.startsWith("javascript:"))).toBe(
          false,
        );
        const image = links.find(
          (link) => link.getAttribute("href") === "https://images.example/chart.png",
        );
        expect(image).toBeDefined();
        expect(image).toHaveAttribute("rel", "noopener noreferrer");
        unmount();
      }
    });

    it("announces a reply when it is complete, never word by word", () => {
      const partial: ChatMessage = {
        id: "r",
        role: "assistant",
        parts: [{ type: "text", text: "Lead with" }],
      };
      const { rerender, container } = renderWith(
        name,
        <AiChat messages={[partial]} status="streaming" />,
      );
      const said = () =>
        [...container.querySelectorAll('[role="status"], [aria-live="polite"]')]
          .map((region) => region.textContent ?? "")
          .join(" ");
      expect(said()).not.toContain("Lead with");
      rerender(
        <AiChat
          messages={[{ ...partial, parts: [{ type: "text", text: "Lead with the seat price" }] }]}
          status="streaming"
        />,
      );
      expect(said()).not.toContain("Lead with");
      rerender(
        <AiChat
          messages={[{ ...partial, parts: [{ type: "text", text: "Lead with the seat price" }] }]}
          status="ready"
        />,
      );
      expect(said()).toMatch(/Reply ready/);
    });

    it("asks before acting: the gate takes no focus and Deny is one click", () => {
      renderWith(name, <AiConfirmation onDecision={() => {}} />);
      expect(document.activeElement).toBe(document.body);
      expect(screen.getAllByRole("button", { name: "Deny" })).toHaveLength(1);
    });
  });
});
