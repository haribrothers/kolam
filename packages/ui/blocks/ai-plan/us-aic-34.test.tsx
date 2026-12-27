import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiQueue } from "../ai-queue/ai-queue";
import { AiSubagent } from "../ai-subagent/ai-subagent";
import { AiTask } from "../ai-task/ai-task";
import { AiPlan } from "./ai-plan";

describe.each(primitiveNames)(
  "US-AIC-34 Show plans, to-dos, current work and subagents (%s)",
  (name) => {
    it("shows the plan's title, count, bar and each step with a mark and a word", async () => {
      const { container } = renderWith(name, <AiPlan />);
      const plan = screen.getByRole("region", { name: "Plan: Move billing to seats" });
      expect(within(plan).getByRole("heading")).toHaveTextContent("Plan · Move billing to seats");
      expect(plan).toHaveTextContent("2 of 5");
      expect(within(plan).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
      const steps = within(plan).getAllByRole("listitem");
      const read = (step: HTMLElement) => (step.querySelector("p")?.textContent ?? "").trim();
      expect(steps.map(read)).toEqual([
        "Step 1: Read the current billing code· , Done· , 4 files",
        "Step 2: Add a seats column to subscriptions· , Done· , 1 migration",
        "Step 3: Charge price × seats at checkout· , In progress",
        "Step 4: Prorate seats added mid-month· , Next",
        "Step 5: Update the pricing page copy· , Next",
      ]);
      expect(steps[0]?.querySelector("svg")).not.toBeNull();
      expect(steps[2]?.querySelector("[data-slot=spinner]")).not.toBeNull();
      expect(steps[3]).toHaveTextContent("4");
      await expectNoAxeIssues(container);
    });

    it("keeps counts in order on a right-to-left page", () => {
      renderWith(
        name,
        <div dir="rtl">
          <AiPlan />
          <AiQueue />
          <AiTask />
        </div>,
      );
      for (const words of ["2 of 5", "4 files", /^\d+ left$/, /^\+\d+$/]) {
        expect(screen.getAllByText(words)[0]?.tagName).toBe("BDI");
      }
    });

    it("shows Edit plan and Stop when given and calls them", () => {
      const onEdit = vi.fn();
      const onStop = vi.fn();
      renderWith(name, <AiPlan onEdit={onEdit} onStop={onStop} />);
      fireEvent.click(screen.getByRole("button", { name: "Edit plan" }));
      fireEvent.click(screen.getByRole("button", { name: "Stop" }));
      expect(onEdit).toHaveBeenCalledOnce();
      expect(onStop).toHaveBeenCalledOnce();
    });

    it("shows no spinner when no step is current", () => {
      renderWith(
        name,
        <AiPlan
          steps={[
            { title: "Read the code", status: "done" },
            { title: "Ship it", status: "next" },
          ]}
        />,
      );
      expect(document.querySelector("[data-slot=spinner]")).toBeNull();
    });

    it("lists the open to-dos with the current one in medium weight, then the done ones folded", async () => {
      const { container } = renderWith(name, <AiQueue />);
      expect(screen.getByRole("heading", { name: "To do" })).toBeVisible();
      expect(container).toHaveTextContent("3 left");
      const open = within(screen.getByRole("list", { name: "Left to do" })).getAllByRole(
        "checkbox",
      );
      expect(open).toHaveLength(3);
      const current = screen.getByText("Update checkout to charge per seat");
      expect(
        screen.getByRole("checkbox", { name: "Update checkout to charge per seat" }),
      ).toHaveAttribute("aria-current", "step");
      expect(current.className).toContain("font-medium");
      const done = screen.getByRole("button", { name: "Done · 2" });
      expect(done).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(done);
      const doneList = screen.getByRole("list", { name: "Done" });
      expect(within(doneList).getByText("Read the seat pricing spec").className).toContain(
        "line-through",
      );
      await expectNoAxeIssues(container);
    });

    it("reads the checkboxes as read only without onToggle, and ticks them with it", () => {
      const { unmount } = renderWith(name, <AiQueue />);
      for (const box of screen.getAllByRole("checkbox")) {
        expect(box).toHaveAttribute("aria-readonly", "true");
      }
      unmount();
      const onToggle = vi.fn();
      renderWith(name, <AiQueue onToggle={onToggle} />);
      const box = screen.getByRole("checkbox", { name: "Prorate seats added mid-month" });
      expect(box).not.toHaveAttribute("aria-readonly");
      fireEvent.click(box);
      expect(onToggle).toHaveBeenCalledWith("q4", true);
    });

    it("shows a running task with its time and steps, the files as chips", async () => {
      const { container } = renderWith(name, <AiTask />);
      const task = screen.getByRole("region", { name: "Updating the checkout" });
      expect(task).toHaveTextContent("Updating the checkout");
      expect(within(task).getByText("0:42").className).toContain("tabular-nums");
      expect(
        task.querySelector("[data-slot=marker] [data-slot=spinner], [data-slot=spinner]"),
      ).not.toBeNull();
      const steps = within(screen.getByRole("list", { name: "Steps of Updating the checkout" }));
      expect(steps.getByText("Read checkout.ts and plans.ts")).toBeVisible();
      expect(steps.getByText("Changed the price to price × seats")).toBeVisible();
      expect(steps.getByText("Updating the order summary")).toBeVisible();
      expect(task).toHaveTextContent("checkout.ts");
      expect(task).toHaveTextContent("12 lines added");
      expect(task).toHaveTextContent("3 removed");
      await expectNoAxeIssues(container);
    });

    it("shows the subagent's tile, name, task, Done badge, steps and result", async () => {
      const { container } = renderWith(name, <AiSubagent defaultOpen />);
      const agent = screen.getByRole("region", { name: "Research agent" });
      expect(agent).toHaveTextContent("Compare 3 billing providers");
      expect(agent.querySelector("header [aria-hidden=true] svg")).not.toBeNull();
      expect(agent.querySelector("header [data-slot=badge]")).toHaveTextContent("Done · 6.1 s");
      expect(within(agent).getByRole("list", { name: "Steps of Research agent" })).toBeVisible();
      expect(agent).toHaveTextContent(
        "ResultAll 3 support per-seat prices. Only one prorates mid-month changes.",
      );
      await expectNoAxeIssues(container);
    });

    it("folds the subagent's steps to leave the header and the result", () => {
      renderWith(name, <AiSubagent defaultOpen />);
      const fold = screen.getByRole("button", { name: "3 steps" });
      fireEvent.click(fold);
      expect(fold).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByText(/Only one prorates/)).toBeVisible();
      expect(screen.getByRole("heading", { name: "Research agent" })).toBeVisible();
    });
  },
);

describe("US-AIC-34 items", () => {
  it.each(["ai-plan", "ai-queue", "ai-task", "ai-subagent"])(
    "%s lists what it imports in uses",
    async (block) => {
      await expectAiUsesMatchImports(block);
    },
  );
});
