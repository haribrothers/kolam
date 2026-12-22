import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeIssues, primitiveNames, renderWith } from "../../test/ai-blocks";
import { runSample } from "./sample-data";
import { type Run, type RunStep, type RunToolCall, ToolRunView } from "./tool-run-view";

const list = () => screen.getByRole("region", { name: "Steps" });
const row = (name: string) => within(list()).getByRole("button", { name: new RegExp(`^${name}`) });
const gate = () => screen.queryByRole("alertdialog");
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const choices = ["Allow once", "Allow for this chat", "Deny"];

const edit = runSample.steps[3] as RunToolCall;
/** The sample, with a second write and another tool's gate after it. */
const longer: Run = {
  ...runSample,
  steps: [
    ...runSample.steps,
    { ...edit, id: "edit-2", label: "Edit 1 file", files: edit.files?.slice(2) },
    {
      type: "tool-call",
      id: "send",
      tool: "send_email",
      label: "Tell the team",
      status: "awaiting-approval",
    },
  ],
};

describe.each(primitiveNames)("US-AIC-07 Approve or deny a tool call at the gate (%s)", (name) => {
  it("asks whether the assistant may edit 3 files, and says nothing is written until then", async () => {
    const { container } = renderWith(name, <ToolRunView />);
    expect(row("Edit 3 files")).toHaveAttribute("aria-pressed", "true");
    const dialog = screen.getByRole("alertdialog", {
      name: "Allow the assistant to edit 3 files?",
    });
    expect(dialog).toHaveTextContent("files.write · nothing is written until you allow it");
    await expectNoAxeIssues(container);
  });

  it("lists the files it will change, a diff preview and the three choices", () => {
    renderWith(name, <ToolRunView />);
    const dialog = gate() as HTMLElement;
    const files = within(dialog).getAllByRole("treeitem");
    // The counts are read out in words after the ones that are drawn.
    const seen = files.map((file) => {
      const copy = file.cloneNode(true) as HTMLElement;
      for (const hidden of copy.querySelectorAll(".sr-only")) hidden.remove();
      return [...copy.querySelectorAll("bdi, [data-slot=tree-view-end] > span")].map((part) =>
        part.textContent?.trim(),
      );
    });
    expect(seen).toEqual([
      ["app/customers/page.tsx", "+96", "Added"],
      ["app/customers/columns.tsx", "+80", "Added"],
      ["lib/api.ts", "+8 −2", "Changed"],
    ]);
    expect(dialog.querySelectorAll("[data-slot=code-block][data-variant=diff]")).toHaveLength(3);
    // The choices stay in view while a long preview scrolls.
    expect(dialog.querySelector("[data-slot=ai-confirmation-actions]")).toHaveClass("sticky");
    for (const choice of choices) {
      expect(within(dialog).getByRole("button", { name: choice })).toBeEnabled();
    }
  });

  it("reports Allow once", () => {
    const onDecision = vi.fn();
    renderWith(name, <ToolRunView onDecision={onDecision} />);
    press("Allow once");
    expect(onDecision.mock.calls).toEqual([[{ stepId: "edit", decision: "allow-once" }]]);
    expect(gate()).toBeNull();
    expect(row("Edit 3 files")).toHaveTextContent("Allowed once");
  });

  it("reports Allow for this chat, and later steps with that tool say so instead of asking", () => {
    const onDecision = vi.fn();
    renderWith(name, <ToolRunView run={longer} onDecision={onDecision} />);
    expect(row("Edit 1 file")).toHaveTextContent("Needs your OK");
    press("Allow for this chat");
    expect(onDecision.mock.calls).toEqual([[{ stepId: "edit", decision: "allow-chat" }]]);
    expect(row("Edit 1 file")).toHaveTextContent("files.write · Allowed for this chat");
    expect(row("Edit 1 file")).not.toHaveTextContent("Needs your OK");
    fireEvent.click(row("Edit 1 file"));
    expect(gate()).toBeNull();
    // Another tool still asks.
    fireEvent.click(row("Tell the team"));
    expect(gate()).toHaveTextContent("Allow the assistant to run send_email?");
  });

  it("reports Deny, and the step says Denied", () => {
    const onDecision = vi.fn();
    renderWith(name, <ToolRunView onDecision={onDecision} />);
    press("Deny");
    expect(onDecision.mock.calls).toEqual([[{ stepId: "edit", decision: "deny" }]]);
    expect(gate()).toBeNull();
    expect(row("Edit 3 files")).toHaveTextContent("Denied");
    fireEvent.click(row("Edit 3 files"));
    expect(screen.getByRole("region", { name: "Output" })).toHaveTextContent(
      "Denied. Nothing was written.",
    );
  });

  it("disables all three while the callback is pending, so a second click does nothing", async () => {
    let settle = () => {};
    const onDecision = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    renderWith(name, <ToolRunView onDecision={onDecision} />);
    const allow = screen.getByRole("button", { name: "Allow once" });
    // Two clicks in one frame, before anything is drawn again.
    act(() => {
      allow.click();
      allow.click();
    });
    for (const choice of choices) {
      expect(screen.getByRole("button", { name: choice })).toBeDisabled();
    }
    press("Deny");
    expect(onDecision).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(gate()).toBeNull();
    // Focus stays with the step the buttons were in.
    expect(screen.getByRole("region", { name: "Edit 3 files" })).toHaveFocus();
  });

  it("says so when the answer didn't go through, and lets the person try again", async () => {
    const onDecision = vi.fn(() => Promise.reject(new Error("offline")));
    renderWith(name, <ToolRunView onDecision={onDecision} />);
    press("Allow once");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your answer didn't go through. Try again.",
    );
    expect(screen.getByRole("button", { name: "Allow once" })).toBeEnabled();
    expect(row("Edit 3 files")).toHaveTextContent("Needs your OK");
  });

  it("gives no button focus when the gate appears", () => {
    const { rerender } = renderWith(
      name,
      <ToolRunView run={{ ...runSample, status: "running", steps: runSample.steps.slice(0, 3) }} />,
    );
    rerender(<ToolRunView run={runSample} />);
    expect(gate()).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("says The assistant needs your approval at once, for each new gate", () => {
    const { container, rerender } = renderWith(
      name,
      <ToolRunView run={{ ...runSample, steps: runSample.steps.slice(0, 3) }} />,
    );
    const live = container.querySelector('[aria-live="assertive"]') as HTMLElement;
    expect(live).toBeEmptyDOMElement();
    rerender(<ToolRunView run={runSample} />);
    expect(live).toHaveTextContent("The assistant needs your approval");
    const first = live.firstElementChild;
    const steps = runSample.steps.map(
      (step): RunStep => (step === edit ? { ...edit, status: "succeeded" } : step),
    );
    rerender(<ToolRunView run={{ ...runSample, steps: [...steps, longer.steps[5] as RunStep] }} />);
    expect(live).toHaveTextContent("The assistant needs your approval");
    // New words in the region, so they are spoken again.
    expect(live.firstElementChild).not.toBe(first);
  });

  it("shows 3 of 7 files, then and 4 more, which shows the rest", () => {
    const files = Array.from({ length: 7 }, (_, index) => ({
      path: `app/part-${index + 1}.tsx`,
      status: "added" as const,
      additions: 1,
      deletions: 0,
      diff: "+export {};",
    }));
    const run: Run = { ...runSample, id: "run_7", steps: [{ ...edit, files }] };
    renderWith(name, <ToolRunView run={run} />);
    expect(screen.getAllByRole("treeitem")).toHaveLength(3);
    const diffs = () => document.querySelectorAll("[data-variant=diff]");
    expect(diffs()).toHaveLength(3);
    press("and 4 more");
    expect(screen.getAllByRole("treeitem")).toHaveLength(7);
    expect(diffs()).toHaveLength(7);
    expect(screen.queryByRole("button", { name: "and 4 more" })).toBeNull();
  });
});
