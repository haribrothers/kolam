import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  liveTexts,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiFileTree } from "../ai-file-tree/ai-file-tree";
import { AiStackTrace } from "../ai-stack-trace/ai-stack-trace";
import { AiTestResults } from "../ai-test-results/ai-test-results";
import { AiTerminal } from "./ai-terminal";
import { terminalSample } from "./sample-data";

describe.each(primitiveNames)(
  "US-AIC-37 Show commands, errors, test runs and changed files (%s)",
  (name) => {
    it("streams a command's output in a terminal titled with it, with a caret and a running footer", async () => {
      const { container } = renderWith(name, <AiTerminal onStop={() => {}} />);
      const block = container.querySelector("[data-slot=code-block]") as HTMLElement;
      expect(block).toHaveTextContent("pnpm test");
      expect(block).toHaveTextContent("vitest run billing");
      const pre =
        block.querySelector("[class*=last-child]") ??
        container.querySelector("[class*=kolam-caret]");
      expect(pre).not.toBeNull();
      expect(container).toHaveTextContent("Running · 0:08");
      expect(container.querySelector("[data-slot=spinner]")).not.toBeNull();
      expect(screen.getByRole("button", { name: "Stop" })).toBeVisible();
      await expectNoAxeIssues(container);
    });

    it("keeps counts and times in order on a right-to-left page", () => {
      renderWith(
        name,
        <div dir="rtl">
          <AiTestResults />
          <AiStackTrace />
        </div>,
      );
      for (const words of ["24 passed", "1.8 s", "6 tests", /^7 more frames/]) {
        expect(screen.getByText(words).tagName).toBe("BDI");
      }
    });

    it("stops on Stop and hides the footer once it isn't running", () => {
      const onStop = vi.fn();
      const { rerender } = renderWith(name, <AiTerminal onStop={onStop} />);
      fireEvent.click(screen.getByRole("button", { name: "Stop" }));
      expect(onStop).toHaveBeenCalledOnce();
      rerender(<AiTerminal onStop={onStop} running={false} />);
      expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
      expect(screen.queryByText(/Running ·/)).toBeNull();
    });

    it("announces the start and the end, never each line", () => {
      const { rerender } = renderWith(
        name,
        <AiTerminal lines={terminalSample.lines.slice(0, 2)} />,
      );
      const before = liveTexts();
      rerender(<AiTerminal lines={terminalSample.lines} />);
      expect(liveTexts()).toEqual(before);
      rerender(<AiTerminal lines={terminalSample.lines} running={false} />);
      expect(liveTexts().join(" ")).toMatch(/finished|done/i);
      expect(liveTexts().join(" ")).not.toContain("vitest");
    });

    it("puts the error in words first, then where, the own frames highlighted, and the actions", async () => {
      const { container } = renderWith(name, <AiStackTrace onAskFix={() => {}} />);
      const error = screen.getByText(
        "TypeError: Cannot read properties of undefined (reading 'seats')",
      );
      const where = screen.getByText(/In create_invoice · 2 of 9 frames from your code/);
      expect(error.compareDocumentPosition(where) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      const block = container.querySelector("[data-slot=code-block]") as HTMLElement;
      const lines = block.querySelectorAll("[data-slot=code-block-line]");
      expect(lines[0]).toHaveTextContent("create_invoice");
      expect(lines[0]).toHaveAttribute("data-highlighted");
      expect(screen.getByRole("button", { name: "7 more frames in node_modules" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Copy trace" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Ask the assistant to fix it" })).toBeVisible();
      await expectNoAxeIssues(container);
    });

    it("shows the folded node_modules frames, and Ask the assistant only with onAskFix", () => {
      renderWith(name, <AiStackTrace />);
      const fold = screen.getByRole("button", { name: "7 more frames in node_modules" });
      expect(fold).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(fold);
      expect(fold).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText(/Layer\.handle/)).toBeVisible();
      expect(screen.queryByRole("button", { name: "Ask the assistant to fix it" })).toBeNull();
    });

    it("shows the run's badges, time, split bar, the failure open with its diff, then the passing files", async () => {
      const { container } = renderWith(name, <AiTestResults />);
      const badges = [...container.querySelectorAll("[data-slot=badge]")];
      expect(badges.map((badge) => badge.textContent)).toEqual(["24 passed", "1 failed"]);
      for (const badge of badges) expect(badge.querySelector("svg")).not.toBeNull();
      expect(container).toHaveTextContent("1.8 s");
      const bar = screen.getByRole("img", { name: "24 passed, 1 failed" });
      expect(bar.querySelector(".bg-success")).toHaveStyle({ flexGrow: "24" });
      expect(bar.querySelector(".bg-danger")).toHaveStyle({ flexGrow: "1" });
      const files = within(screen.getByRole("list", { name: "Test files" }));
      const rows = files.getAllByRole("listitem");
      expect(rows[0]).toHaveTextContent("Expected 0, received 49");
      expect(rows[0]).toHaveTextContent("- Expected 0");
      expect(rows[0]).toHaveTextContent("+ Received 49");
      expect(rows[1]).toHaveTextContent("seats.test.ts");
      expect(rows[1]).toHaveTextContent("6 tests");
      expect(rows[1]).toHaveTextContent("41 ms");
      await expectNoAxeIssues(container);
    });

    it("shows the changed files as a tree with counts and letters read as words, deleted ones struck through", async () => {
      const { container } = renderWith(name, <AiFileTree />);
      expect(container).toHaveTextContent("4 files changed");
      expect(container).toHaveTextContent("+84 −131");
      const tree = screen.getByRole("tree", { name: "Changed files" });
      const items = within(tree).getAllByRole("treeitem");
      const seats = items.find((item) => item.textContent?.includes("seats.ts")) as HTMLElement;
      expect(seats).toHaveTextContent("A");
      expect(seats).toHaveTextContent("Added");
      const legacy = items.find((item) =>
        item.textContent?.includes("legacy-plans.ts"),
      ) as HTMLElement;
      expect(legacy).toHaveTextContent("Deleted");
      expect(within(legacy).getByText("legacy-plans.ts").className).toContain("line-through");
      const checkout = items.find((item) =>
        item.textContent?.includes("checkout.ts"),
      ) as HTMLElement;
      expect(checkout).toHaveTextContent("Changed");
      await expectNoAxeIssues(container);
    });

    it("jumps to a file as its name is typed, and Enter on a folder folds it", async () => {
      const user = userEvent.setup();
      renderWith(name, <AiFileTree />);
      await user.tab();
      await user.keyboard("che");
      expect(document.activeElement).toHaveTextContent(/^checkout\.ts/);
      await user.keyboard("{Home}{Enter}");
      expect(document.activeElement).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("checkout.ts")).toBeNull();
    });

    it("says each test file passed or failed", () => {
      renderWith(name, <AiTestResults />);
      const words = [...document.querySelectorAll("[data-slot=trace-status]")].map((status) =>
        status.textContent?.replace(/^, /, ""),
      );
      expect(words).toEqual(["Failed", "Passed", "Passed", "Passed", "Passed"]);
    });

    it("moves with the arrow keys like a tree and opens a file with Enter", async () => {
      const user = userEvent.setup();
      const onOpenFile = vi.fn();
      renderWith(name, <AiFileTree onOpenFile={onOpenFile} />);
      const items = () => screen.getAllByRole("treeitem");
      await user.tab();
      const first = items()[0] as HTMLElement;
      expect(first).toHaveFocus();
      expect(first).toHaveAttribute("aria-expanded", "true");
      await user.keyboard("{ArrowLeft}");
      expect(first).toHaveAttribute("aria-expanded", "false");
      await user.keyboard("{ArrowRight}");
      expect(first).toHaveAttribute("aria-expanded", "true");
      await user.keyboard("{ArrowDown}");
      const next = document.activeElement as HTMLElement;
      expect(next).not.toBe(first);
      await user.keyboard("{End}");
      const last = items().at(-1) as HTMLElement;
      expect(last).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(onOpenFile).toHaveBeenCalledWith(expect.stringMatching(/^src\//));
      await user.keyboard("{Home}");
      expect(first).toHaveFocus();
    });
  },
);

describe("US-AIC-37 items", () => {
  it.each(["ai-terminal", "ai-stack-trace", "ai-test-results", "ai-file-tree"])(
    "%s lists what it imports in uses",
    async (block) => {
      await expectAiUsesMatchImports(block);
    },
  );
});
