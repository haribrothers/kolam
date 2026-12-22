import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  liveTexts,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiAgentRouting, confidenceText } from "./ai-agent-routing";
import { type RouteAgent, routingSample } from "./sample-data";

const stops = () =>
  within(screen.getByRole("list", { name: "Route" }))
    .getAllByRole("listitem")
    .filter((item) => item.parentElement?.getAttribute("aria-label") === "Route");

describe.each(primitiveNames)(
  "US-AIC-38 Show which agent took a request, and each hand-off (%s)",
  (name) => {
    it("counts the agents and lists them in order with a tile, a status word and a time", async () => {
      const { container } = renderWith(name, <AiAgentRouting />);
      expect(container).toHaveTextContent("Route · 3 agents");
      const rows = stops();
      expect(rows.map((row) => row.getAttribute("data-status"))).toEqual([
        "done",
        "done",
        "done",
        "working",
      ]);
      expect(rows[0]).toHaveTextContent("Triage");
      expect(rows[0]).toHaveTextContent("Done");
      expect(rows[0]).toHaveTextContent("1.2 s");
      expect(rows[0]?.querySelector("[aria-hidden=true] svg")).not.toBeNull();
      await expectNoAxeIssues(container);
    });

    it("keeps an agent's time in order on a right-to-left page", () => {
      renderWith(
        name,
        <div dir="rtl">
          <AiAgentRouting />
        </div>,
      );
      expect(screen.getByText("1.2 s").tagName).toBe("BDI");
    });

    it("puts the reason and the confidence on the line between two agents", () => {
      renderWith(name, <AiAgentRouting />);
      const billing = stops()[1] as HTMLElement;
      expect(billing).toHaveTextContent("Billing question · handed to Billing");
      expect(billing).toHaveTextContent("High · 0.92");
      expect(confidenceText(0.92)).toBe("High · 0.92");
      expect(confidenceText(0.6)).toBe("Medium · 0.60");
    });

    it("spins only for the working agent while running, and the ones after it wait", () => {
      const agents: RouteAgent[] = [
        { id: "a", name: "Triage", status: "done", durationMs: 1200 },
        { id: "b", name: "Billing", status: "working" },
        { id: "c", name: "Payments", status: "done" },
      ];
      const handoffs = [
        { from: "a", to: "b", reason: "Billing question" },
        { from: "b", to: "c", reason: "Card refunds" },
      ];
      const { rerender } = renderWith(
        name,
        <AiAgentRouting agents={agents} handoffs={handoffs} running />,
      );
      const [, working, after] = stops();
      expect(working).toHaveTextContent("Working");
      expect(working?.querySelector("[data-slot=spinner]")).not.toBeNull();
      expect(after).toHaveTextContent("Waiting");
      rerender(<AiAgentRouting agents={agents} handoffs={handoffs} running={false} />);
      expect(document.querySelector("[data-slot=spinner]")).toBeNull();
    });

    it("opens an agent to its trace or its subagent, and shows only the header when closed", () => {
      renderWith(name, <AiAgentRouting />);
      const triage = within(stops()[0] as HTMLElement).getByRole("button");
      expect(triage).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(triage);
      expect(triage).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("list", { name: "Steps of Triage" })).toBeVisible();
      const payments = within(stops()[2] as HTMLElement).getAllByRole("button")[0] as HTMLElement;
      fireEvent.click(payments);
      expect(screen.getByRole("region", { name: "Card refunds agent" })).toBeVisible();
    });

    it("marks a hand-off that came back as Returned, with the agent again in its place", () => {
      renderWith(name, <AiAgentRouting />);
      const again = stops()[3] as HTMLElement;
      expect(again).toHaveTextContent("Returned");
      expect(again).toHaveTextContent("Billing");
    });

    it("announces each new hand-off politely and reads the route as an ordered list", () => {
      const first = routingSample.agents.slice(0, 2);
      const { rerender } = renderWith(
        name,
        <AiAgentRouting agents={first} handoffs={routingSample.handoffs.slice(0, 1)} />,
      );
      expect(liveTexts()).toEqual([]);
      rerender(
        <AiAgentRouting
          agents={routingSample.agents.slice(0, 3)}
          handoffs={routingSample.handoffs.slice(0, 2)}
        />,
      );
      expect(liveTexts()).toContain("Handed to Payments: card refunds");
      expect(screen.getByRole("list", { name: "Route" }).tagName).toBe("OL");
    });

    it("draws no line for a single agent and folds a long route's middle", () => {
      const { unmount } = renderWith(
        name,
        <AiAgentRouting agents={[{ id: "a", name: "Triage", status: "done" }]} handoffs={[]} />,
      );
      expect(document.querySelector("[data-slot=ai-agent-routing-handoff]")).toBeNull();
      unmount();
      const agents: RouteAgent[] = Array.from({ length: 8 }, (_, index) => ({
        id: `a${index}`,
        name: `Agent ${index + 1}`,
        status: "done",
      }));
      const handoffs = agents.slice(1).map((agent, index) => ({
        from: `a${index}`,
        to: agent.id,
        reason: "Next step",
      }));
      renderWith(name, <AiAgentRouting agents={agents} handoffs={handoffs} />);
      const more = screen.getByRole("button", { name: "4 more agents" });
      fireEvent.click(more);
      expect(screen.getByText("Agent 4")).toBeVisible();
    });
  },
);

describe("US-AIC-38 items", () => {
  it("ai-agent-routing lists what it imports in uses", async () => {
    await expectAiUsesMatchImports("ai-agent-routing");
  });
});
