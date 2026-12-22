import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiConfirmation } from "../ai-confirmation/ai-confirmation";
import { AiTool } from "./ai-tool";

describe.each(primitiveNames)("US-AIC-36 Show tool calls and ask before they run (%s)", (name) => {
  it("shows the call open, with its input and output in code blocks", async () => {
    const { container } = renderWith(name, <AiTool />);
    expect(container).toHaveTextContent("create_invoice");
    expect(container).toHaveTextContent("Tool call");
    expect(container).toHaveTextContent("0.9 s");
    const blocks = [...container.querySelectorAll("[data-slot=code-block]")];
    expect(blocks).toHaveLength(2);
    expect(blocks[0]?.textContent?.replace(/\s+/g, " ")).toContain(
      '"customer": "Saffron Cafe", "seats": 12',
    );
    expect(blocks[1]?.textContent?.replace(/\s+/g, " ")).toContain(
      '"id": "INV-0042", "status": "draft"',
    );
    expect(container).toHaveTextContent("Input");
    expect(container).toHaveTextContent("Output");
    await expectNoAxeIssues(container);
  });

  it("changes its word from Waiting to Running to Done in the same row", () => {
    const { container, rerender } = renderWith(name, <AiTool status="pending" />);
    // One row the whole time: the call never adds a second row as it goes on.
    const rows = () => [...container.querySelectorAll("[data-slot=trace-step]")];
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Waiting");
    rerender(<AiTool status="running" />);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Running");
    rerender(<AiTool status="succeeded" />);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Done");
  });

  it("lets the three choices wrap in a narrow space instead of running over the edge", () => {
    renderWith(name, <AiConfirmation />);
    const row = screen.getByRole("button", { name: "Allow once" }).parentElement as HTMLElement;
    expect(row).toHaveClass("flex-wrap", "max-sm:[&>button]:flex-auto");
    // Buttons with no width of their own would squeeze onto one row and spill their words.
    expect(row.className).not.toMatch(/flex-1/);
  });

  it("says Needs your OK and Denied as the call's status, not Waiting and Skipped", () => {
    const { container, rerender } = renderWith(name, <AiTool status="awaiting-approval" />);
    const word = () =>
      container.querySelector("[data-slot=trace-status]")?.textContent?.replace(/^, /, "");
    expect(word()).toBe("Needs your OK");
    rerender(<AiTool status="denied" />);
    expect(word()).toBe("Denied");
  });

  it("asks before sending, with the tool, details, note and three choices", async () => {
    const { container } = renderWith(name, <AiConfirmation onDecision={() => {}} />);
    const dialog = screen.getByRole("alertdialog", { name: "Send an email to 12 customers?" });
    expect(dialog).toHaveTextContent("send_email · needs your OK");
    expect(dialog).toHaveTextContent("ToCustomers on the Team plan");
    expect(dialog).toHaveTextContent("SubjectYour plan is changing on 1 January");
    expect(dialog).toHaveTextContent(
      "Nothing is sent until you allow it. Sent emails can't be recalled.",
    );
    expect(
      within(dialog)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Allow once", "Allow for this chat", "Deny"]);
    await expectNoAxeIssues(container);
  });

  it("reports each decision and keeps all three disabled while it is pending", () => {
    const onDecision = vi.fn();
    const { rerender } = renderWith(name, <AiConfirmation onDecision={onDecision} />);
    fireEvent.click(screen.getByRole("button", { name: "Allow once" }));
    fireEvent.click(screen.getByRole("button", { name: "Allow for this chat" }));
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));
    expect(onDecision.mock.calls.map(([decision]) => decision)).toEqual([
      "allow-once",
      "allow-chat",
      "deny",
    ]);
    rerender(<AiConfirmation onDecision={onDecision} pending />);
    for (const label of ["Allow once", "Allow for this chat", "Deny"]) {
      expect(screen.getByRole("button", { name: label })).toBeDisabled();
    }
  });

  it("gives no button focus when it appears", () => {
    renderWith(name, <AiConfirmation onDecision={() => {}} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("is an alert dialog named by its title, with the warning edge and icon", () => {
    renderWith(name, <AiConfirmation onDecision={() => {}} />);
    const dialog = screen.getByRole("alertdialog", { name: "Send an email to 12 customers?" });
    expect(dialog.className).toContain("ring-[1.5px]");
    expect(dialog.className).toContain("ring-warning");
    expect(dialog.querySelector(".bg-warning-subtle svg")).not.toBeNull();
  });
});

describe("US-AIC-36 items", () => {
  it.each(["ai-tool", "ai-confirmation"])("%s lists what it imports in uses", async (block) => {
    await expectAiUsesMatchImports(block);
  });
});
