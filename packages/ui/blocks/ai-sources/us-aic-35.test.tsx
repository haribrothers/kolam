import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AiInlineCitation } from "../ai-inline-citation/ai-inline-citation";
import { AiSources } from "./ai-sources";

describe.each(primitiveNames)(
  "US-AIC-35 Cite sources at the end of a reply and in the sentence (%s)",
  (name) => {
    it("reads Used 4 sources with a chevron while folded", async () => {
      const { container } = renderWith(name, <AiSources />);
      const trigger = screen.getByRole("button", { name: "Used 4 sources" });
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(trigger.querySelector("svg")).not.toBeNull();
      await expectNoAxeIssues(container);
    });

    it("lists each source with its number, tile, title and domain, each a link", async () => {
      const { container } = renderWith(name, <AiSources />);
      fireEvent.click(screen.getByRole("button", { name: "Used 4 sources" }));
      const rows = within(screen.getByRole("list", { name: "Sources" })).getAllByRole("listitem");
      expect(rows).toHaveLength(4);
      expect(rows[0]).toHaveTextContent("1");
      expect(rows[0]).toHaveTextContent("Plans and pricing");
      expect(rows[0]).toHaveTextContent("acme.dev/pricing");
      expect(rows[0]?.querySelector("[aria-hidden=true]")).toHaveTextContent("A");
      const link = within(rows[0] as HTMLElement).getByRole("link");
      expect(link).toHaveAttribute("href", "https://acme.dev/pricing");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expectNoAxeIssues(container);
    });

    it("makes a source that isn't http or https plain text", () => {
      renderWith(
        name,
        <AiSources
          defaultOpen
          sources={[
            { id: "a", title: "Script", url: "javascript:alert(1)" },
            { id: "b", title: "Local file", url: "file:///etc/hosts" },
          ]}
        />,
      );
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.getByText("Script")).toBeVisible();
    });

    it("shows the source's card on focus with tile, domain, title, excerpt and Open source", async () => {
      const user = userEvent.setup();
      const { container } = renderWith(
        name,
        <p>
          Seats added mid-month are charged for the days left
          <AiInlineCitation />.
        </p>,
      );
      const citation = screen.getByRole("button", { name: "Source 1" });
      await user.tab();
      expect(citation).toHaveFocus();
      await user.keyboard("{Enter}");
      const card = await screen.findByText("Billing FAQ · Adding seats");
      const content = card.closest("[data-slot=hover-card-content]") as HTMLElement;
      expect(content).toHaveTextContent("acme.dev/billing-faq");
      expect(content.querySelector("blockquote")).toHaveTextContent(/Seats you add partway/);
      expect(within(content).getByRole("link", { name: /Open source/ })).toHaveAttribute(
        "href",
        "https://acme.dev/billing-faq",
      );
      await expectNoAxeIssues(container);
    });

    it("is a button named Source 1, tinted with the accent and ringed when focused", () => {
      renderWith(name, <AiInlineCitation />);
      const citation = screen.getByRole("button", { name: "Source 1" });
      expect(citation).toHaveTextContent("1");
      expect(citation.className).toContain("focus-visible:bg-accent-subtle");
      expect(citation.className).toContain("focus-visible:text-accent-text");
      expect(citation.className).toMatch(/focus|ring/);
    });

    it("shows only the title and domain for a source without an excerpt", async () => {
      renderWith(
        name,
        <AiInlineCitation
          number={2}
          source={{ id: "p", title: "Plans and pricing", url: "https://acme.dev/pricing" }}
        />,
      );
      const citation = screen.getByRole("button", { name: "Source 2" });
      act(() => citation.focus());
      fireEvent.keyDown(citation, { key: "Enter" });
      const title = await screen.findByText("Plans and pricing");
      const content = title.closest("[data-slot=hover-card-content]") as HTMLElement;
      expect(content.querySelector("blockquote")).toBeNull();
    });
  },
);

describe("US-AIC-35 items", () => {
  it.each(["ai-sources", "ai-inline-citation"])(
    "%s lists what it imports in uses",
    async (block) => {
      await expectAiUsesMatchImports(block);
    },
  );
});
