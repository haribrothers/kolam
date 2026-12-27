import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  liveTexts,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiChainOfThought } from "../ai-chain-of-thought/ai-chain-of-thought";
import { AiReasoning } from "./ai-reasoning";
import { reasoningSample } from "./sample-data";

describe.each(primitiveNames)(
  "US-AIC-33 Show the assistant's thinking as it streams (%s)",
  (name) => {
    it("shimmers Thinking over the open text, with a start-side line and a caret after the last word", async () => {
      const { container } = renderWith(name, <AiReasoning streaming />);
      const trigger = screen.getByRole("button", { name: "Thinking" });
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger.querySelector("[data-slot=text-shimmer]")).not.toBeNull();
      const text = container.querySelector("[data-slot=model-text]") as HTMLElement;
      expect(text.className).toContain("border-s-[length:var(--ai-reasoning-line-width,2px)]");
      expect(text.className).toContain("border-border");
      expect(text.lastElementChild?.querySelector("[data-slot=model-text-caret]")).not.toBeNull();
      await expectNoAxeIssues(container);
    });

    it("folds to Thought for 12 s when streaming ends", () => {
      const { rerender } = renderWith(name, <AiReasoning streaming />);
      rerender(<AiReasoning streaming={false} durationMs={12_000} />);
      const line = screen.getByRole("button", { name: "Thought for 12 s" });
      expect(line).toHaveAttribute("aria-expanded", "false");
      expect(line.querySelector("[data-slot=icon]")).not.toBeNull();
    });

    it("opens the folded line", () => {
      renderWith(name, <AiReasoning />);
      const line = screen.getByRole("button", { name: "Thought for 12 s" });
      fireEvent.click(line);
      expect(line).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText(/priced per seat/)).toBeVisible();
    });

    it("announces nothing while the text arrives, then Thought for 12 s once", () => {
      const { rerender } = renderWith(name, <AiReasoning streaming text="The Team plan" />);
      expect(liveTexts()).toEqual([]);
      rerender(<AiReasoning streaming text="The Team plan is priced per seat" />);
      expect(liveTexts()).toEqual([]);
      rerender(<AiReasoning streaming={false} text={reasoningSample.text} durationMs={12_000} />);
      expect(liveTexts()).toEqual(["Thought for 12 s"]);
      rerender(<AiReasoning streaming={false} text={reasoningSample.text} durationMs={12_000} />);
      expect(liveTexts()).toEqual(["Thought for 12 s"]);
    });

    it("lists the chain of thought's steps joined by a line, with source chips, then the answer", async () => {
      const { container } = renderWith(name, <AiChainOfThought defaultOpen />);
      expect(
        screen.getByRole("button", { name: "Checked 3 plans and 2 discounts" }),
      ).toHaveAttribute("aria-expanded", "true");
      const steps = within(screen.getByRole("list", { name: "Steps" }))
        .getAllByRole("listitem")
        .filter((item) => item.parentElement?.getAttribute("aria-label") === "Steps");
      expect(steps.map((step) => step.textContent)).toEqual([
        "Looked up the current plan pricesacme.dev/pricingacme.dev/billing-faq",
        "Found a 20% yearly discount on Team and Business",
        "Worked out both totals for 25 seats over a year",
        "Answer: Team comes to $2,880 a year for 25 seats, and Business to $5,760.",
      ]);
      expect(steps[0]?.querySelector("svg")).not.toBeNull();
      expect(steps[0]?.querySelector(".bg-border")).not.toBeNull();
      await expectNoAxeIssues(container);
    });

    it("shows only the summary while the chain of thought is closed", () => {
      renderWith(name, <AiChainOfThought />);
      expect(
        screen.getByRole("button", { name: "Checked 3 plans and 2 discounts" }),
      ).toHaveAttribute("aria-expanded", "false");
      // One library unmounts closed content and the other keeps it hidden; neither shows it.
      const step = screen.queryByText("Found a 20% yearly discount on Team and Business");
      if (step) expect(step.closest("[hidden], [inert], [data-state=closed]")).not.toBeNull();
    });

    it("treats reasoning as untrusted model output", () => {
      const { container } = renderWith(
        name,
        <AiReasoning
          defaultOpen
          text={'<img src=x onerror="alert(1)"> [run](javascript:alert(1))'}
        />,
      );
      expect(container.querySelector("img")).toBeNull();
      expect(container.querySelector("a")).toBeNull();
      expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
    });
  },
);

describe("US-AIC-33 items", () => {
  it.each(["ai-reasoning", "ai-chain-of-thought"])(
    "%s lists what it imports in uses",
    async (block) => {
      await expectAiUsesMatchImports(block);
    },
  );
});
