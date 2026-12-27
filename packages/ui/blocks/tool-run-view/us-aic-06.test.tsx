import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  liveTexts,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import type { ReasoningPart, ToolCallPart } from "../ai-message/chat-types";
import type { ToolCallStatus } from "../ai-tool/ai-tool";
import { runSample } from "./sample-data";
import { type Run, type RunStep, ToolRunView, tokenCount, took } from "./tool-run-view";

const list = () => screen.getByRole("region", { name: "Steps" });
const rows = () => within(list()).getAllByRole("button");
const row = (name: string) => within(list()).getByRole("button", { name: new RegExp(`^${name}`) });
/** What a row says, as it is read: name, detail, status word. */
const said = (element: HTMLElement) =>
  (element.textContent ?? "").split(", ").map((part) => part.trim());

const withStatuses = (...statuses: ToolCallStatus[]): Run => ({
  id: "run_statuses",
  title: "Every status",
  status: "running",
  durationMs: 840,
  tokens: 840,
  steps: statuses.map((status) => ({
    type: "tool-call",
    id: status,
    tool: "shell",
    label: `Step ${status}`,
    status,
  })),
});

describe.each(primitiveNames)("US-AIC-06 Follow a run step by step (%s)", (name) => {
  it("heads the run with Back to chat, its title, Waiting for you and its steps, time and tokens", async () => {
    const { container } = renderWith(name, <ToolRunView />);
    expect(screen.getByRole("button", { name: "Back to chat" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Run details · Build a customers page",
    );
    expect(screen.getByText("Waiting for you")).toBeVisible();
    expect(screen.getByText("5 steps · 14.2 s · 12.4k tokens")).toBeVisible();
    await expectNoAxeIssues(container);
  });

  it("lists each step with an icon, its name, a detail and a status word", () => {
    renderWith(name, <ToolRunView />);
    expect(rows().map(said)).toEqual([
      ["Planned the change", "Reasoning · 6.1 s", "Done"],
      ["Searched the Kolam registry", "kolam_search · 3 results", "Done"],
      ["Ran npx kolam add data-table-01", "shell · 4.2 s", "Done"],
      ["Edit 3 files", "files.write · needs your OK", "Needs your OK"],
      ["Run the type check", "shell · waiting", "Waiting"],
    ]);
    for (const item of within(list()).getAllByRole("listitem")) {
      expect(item.querySelector("[data-slot=tool-run-view-icon]")).not.toBeNull();
    }
  });

  it("keeps times, tokens and details in order on a right-to-left page", () => {
    renderWith(
      name,
      <div dir="rtl">
        <ToolRunView />
      </div>,
    );
    expect(screen.getByText(/5 steps · 14\.2 s · 12\.4k tokens/).closest("bdi")).not.toBeNull();
    expect(screen.getByText("shell · 4.2 s").closest("bdi")).not.toBeNull();
    expect(screen.getByText("Took —").closest("bdi")).not.toBeNull();
    for (const counts of screen.getAllByText("+184")) {
      expect(counts.closest("[dir=ltr]")).not.toBeNull();
    }
  });

  it("draws every status with its own icon, tone and word", async () => {
    renderWith(
      name,
      <ToolRunView
        run={withStatuses(
          "succeeded",
          "awaiting-approval",
          "pending",
          "running",
          "failed",
          "denied",
        )}
      />,
    );
    const looks = within(list())
      .getAllByRole("listitem")
      .map((item) => {
        const tile = item.querySelector("[data-slot=tool-run-view-icon]") as HTMLElement;
        const tone = [...tile.classList].find((entry) => entry.startsWith("bg-"));
        return [tone, said(within(item).getByRole("button")).at(-1)];
      });
    expect(looks).toEqual([
      ["bg-success-subtle", "Done"],
      ["bg-warning-subtle", "Needs your OK"],
      ["bg-muted", "Waiting"],
      ["bg-muted", "Running"],
      ["bg-danger-subtle", "Failed"],
      ["bg-muted", "Denied"],
    ]);
    const tile = (status: string) =>
      list().querySelector(`[data-slot=tool-run-view-icon][data-status=${status}]`) as HTMLElement;
    expect(tile("awaiting-approval")).toHaveTextContent("!");
    // Only a failure is red, whatever the theme's accent.
    expect(tile("running").className).not.toMatch(/accent|danger/);
    // The spinner waits a moment, so a quick step never flashes it.
    expect(tile("running").querySelector("[data-slot=spinner]")).toBeNull();
    await waitFor(() =>
      expect(tile("running").querySelector("[data-slot=spinner]")).not.toBeNull(),
    );
    // Failed and denied share the cross; pending has a drawing of its own.
    expect(tile("failed").innerHTML).toBe(tile("denied").innerHTML);
    expect(tile("pending").innerHTML).not.toBe(tile("denied").innerHTML);
  });

  it("marks a clicked step selected and shows its input, output, tool and time", async () => {
    const { container } = renderWith(name, <ToolRunView />);
    fireEvent.click(row("Searched the Kolam registry"));
    expect(row("Searched the Kolam registry")).toHaveAttribute("aria-pressed", "true");
    expect(rows().filter((el) => el.getAttribute("aria-pressed") === "true")).toHaveLength(1);
    const pane = screen.getByRole("region", { name: "Searched the Kolam registry" });
    expect(within(pane).getByRole("region", { name: "Input" })).toHaveTextContent(
      '{ "query": "data table filters export" }',
    );
    expect(within(pane).getByRole("region", { name: "Output" })).toHaveTextContent(
      '"name": "data-table-01"',
    );
    expect(pane).toHaveTextContent("Tool: kolam_search");
    expect(pane).toHaveTextContent("Took 3.9 s");
    await expectNoAxeIssues(container);
  });

  it("moves the selection with Up and Down, and keeps the list one Tab stop", async () => {
    const user = userEvent.setup();
    renderWith(name, <ToolRunView />);
    expect(rows().filter((el) => el.tabIndex === 0)).toEqual([row("Edit 3 files")]);
    row("Edit 3 files").focus();
    await user.keyboard("{ArrowDown}");
    expect(row("Run the type check")).toHaveFocus();
    expect(row("Run the type check")).toHaveAttribute("aria-pressed", "true");
    // The last step has nothing under it.
    await user.keyboard("{ArrowDown}");
    expect(row("Run the type check")).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(row("Ran npx kolam add")).toHaveFocus();
    expect(screen.getByRole("region", { name: /^Ran npx kolam add/ })).toHaveTextContent(
      "Tool: shell",
    );
    await user.keyboard("{Home}");
    expect(row("Planned the change")).toHaveAttribute("aria-pressed", "true");
    expect(rows().filter((el) => el.tabIndex === 0)).toHaveLength(1);
  });

  it("calls onBack from the arrow", () => {
    const onBack = vi.fn();
    renderWith(name, <ToolRunView onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Back to chat" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("follows the run until a step is picked, and says each change politely", () => {
    const { rerender } = renderWith(name, <ToolRunView run={withStatuses("running", "pending")} />);
    expect(row("Step running")).toHaveAttribute("aria-pressed", "true");
    const next = withStatuses("running", "pending");
    const [first, second] = next.steps as [RunStep, RunStep];
    const later: Run = {
      ...next,
      steps: [
        { ...first, status: "succeeded" } as RunStep,
        { ...second, status: "running" } as RunStep,
      ],
    };
    rerender(<ToolRunView run={later} />);
    expect(row("Step pending")).toHaveAttribute("aria-pressed", "true");
    expect(liveTexts()).toContain("Step running: Done. Step pending: Running");
    fireEvent.click(row("Step running"));
    rerender(<ToolRunView run={{ ...later, status: "succeeded" }} />);
    expect(row("Step running")).toHaveAttribute("aria-pressed", "true");
  });

  it("shows reasoning as text, with raw HTML left as the characters it is", () => {
    const run: Run = {
      ...runSample,
      id: "run_html",
      steps: [{ type: "reasoning", text: 'Try <img src="x" onerror="alert(1)">', durationMs: 400 }],
    };
    renderWith(name, <ToolRunView run={run} />);
    const pane = screen.getByRole("region", { name: "Reasoning" });
    expect(pane.querySelector("img")).toBeNull();
    expect(pane).toHaveTextContent('<img src="x" onerror="alert(1)">');
  });
});

describe("US-AIC-06 formats and contract", () => {
  it("counts tokens as 12.4k and shows times under a second in ms", () => {
    expect([840, 1000, 12_400, 999_960, 1_240_000].map(tokenCount)).toEqual([
      "840",
      "1k",
      "12.4k",
      "1M",
      "1.2M",
    ]);
    expect([undefined, 400, 999, 6100, 59_960, 64_000].map(took)).toEqual([
      "—",
      "400 ms",
      "999 ms",
      "6.1 s",
      "1 min 0 s",
      "1 min 4 s",
    ]);
  });

  it("takes the reasoning and tool-call parts of a chat message as they are", () => {
    const parts: (ReasoningPart | ToolCallPart)[] = [
      { type: "reasoning", text: "Look first." },
      { type: "tool-call", id: "a", tool: "shell", label: "Ran the tests", status: "succeeded" },
    ];
    const steps: RunStep[] = [
      ...parts,
      { type: "tool-call", id: "b", tool: "files.read", status: "succeeded" },
    ];
    renderWith("base-ui", <ToolRunView run={{ ...runSample, steps }} />);
    expect(row("files\\.read")).toBeInTheDocument();
  });

  it("lists what it imports in uses", async () => {
    await expectAiUsesMatchImports("tool-run-view");
  });
});
