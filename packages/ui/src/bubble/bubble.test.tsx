import { eachPrimitive } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Bubble } from ".";
import { BubbleDemo } from "./bubble.demo";
import { BubbleReactionsDemo } from "./bubble.reactions.demo";
import { BubbleStates } from "./bubble.states";
import { reactionName } from "./styles";

const content = (container: HTMLElement) =>
  container.querySelector("[data-slot=bubble-content]") as HTMLElement;
const root = (container: HTMLElement) =>
  container.querySelector("[data-slot=bubble]") as HTMLElement;

const reactions = [
  { id: "like", label: "Like", icon: <span aria-hidden="true">+</span>, count: 3, pressed: true },
  { id: "love", label: "Love", icon: <span aria-hidden="true">*</span>, count: 1 },
];

/** jsdom lays nothing out, so a folded text reports its full and its clamped height from here. */
function textHeights(full: number, clamped: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(full);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(clamped);
}

afterEach(() => vi.restoreAllMocks());

// Bubble has no primitive of its own; its reactions are the installed toggle.
describe.each(eachPrimitive({ "base-ui": Bubble, radix: Bubble }))(
  "US-CMP-46 Bubble (%s toggle)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("uses the muted surface when received, primary when sent, an edge for outline and no surface for ghost", () => {
      const classes = (variant: "default" | "primary" | "outline" | "ghost") => {
        const { container, unmount } = renderIn(<Bubble variant={variant}>Hello</Bubble>);
        const value = content(container).className;
        expect(root(container)).toHaveAttribute("data-variant", variant);
        unmount();
        return value;
      };
      expect(classes("default")).toMatch(/\bbg-muted\b/);
      const primary = classes("primary");
      expect(primary).toMatch(/\bbg-primary\b/);
      expect(primary).toMatch(/\btext-primary-foreground\b/);
      const outline = classes("outline");
      expect(outline).toMatch(/\bborder\b/);
      expect(outline).toMatch(/\bborder-border\b/);
      expect(outline).toMatch(/\bbg-surface\b/);
      const ghost = classes("ghost");
      expect(ghost).toMatch(/\bbg-transparent\b/);
      expect(ghost).toMatch(/\bpx-0\b/);
      expect(ghost).not.toMatch(/\bbg-muted\b/);
    });

    it("sits at the end of the thread with its 4 px corner at the bottom end", () => {
      const { container } = renderIn(<Bubble align="end">Sent</Bubble>);
      // Logical margins and corners: right in left-to-right text, left in right-to-left.
      expect(root(container).className).toMatch(/\bms-auto\b/);
      expect(content(container).className).toMatch(/\brounded-2xl\b/);
      expect(content(container).className).toMatch(/\brounded-ee-xs\b/);
      expect(content(container).className).not.toMatch(/rounded-(ss|se|es)-xs/);
    });

    it("sits at the start by default with its 4 px corner at the bottom start", () => {
      const { container } = renderIn(<Bubble>Received</Bubble>);
      expect(root(container).className).toMatch(/\bme-auto\b/);
      expect(content(container).className).toMatch(/\brounded-es-xs\b/);
    });

    it("groups a run of three: 2 px apart, 4 px corners on the grouped side, 16 px elsewhere", () => {
      const { container } = renderIn(
        <div>
          <Bubble group="first">Morning</Bubble>
          <Bubble group="middle">The build passed overnight</Bubble>
          <Bubble group="last">Shall I ship it?</Bubble>
        </div>,
      );
      const [first, middle, last] = [
        ...container.querySelectorAll<HTMLElement>("[data-slot=bubble]"),
      ] as [HTMLElement, HTMLElement, HTMLElement];
      expect(first.className).not.toMatch(/\bmt-0\.5\b/);
      expect(middle.className).toMatch(/\bmt-0\.5\b/);
      expect(last.className).toMatch(/\bmt-0\.5\b/);
      const corners = (bubble: HTMLElement) =>
        (content(bubble).className.match(/rounded-(?:ss|se|es|ee)-xs/g) ?? []).sort();
      expect(corners(first)).toEqual(["rounded-es-xs"]);
      expect(corners(middle)).toEqual(["rounded-es-xs", "rounded-ss-xs"]);
      expect(corners(last)).toEqual(["rounded-es-xs", "rounded-ss-xs"]);
      for (const bubble of [first, middle, last]) {
        expect(content(bubble).className).toMatch(/\brounded-2xl\b/);
      }
    });

    it("shows one name and one avatar for a run", () => {
      renderIn(<BubbleDemo />);
      const run = screen.getByTestId("bubble-run");
      expect(run.querySelectorAll("[data-slot=bubble]")).toHaveLength(3);
      expect(run.querySelectorAll("[data-slot=avatar]")).toHaveLength(1);
      expect(within(run).getAllByText("Asha Kumar")).toHaveLength(1);
    });

    it("draws each reaction as a toggle button named with its count", () => {
      renderIn(<Bubble reactions={reactions}>Theme published.</Bubble>);
      const group = screen.getByRole("group", { name: "Reactions" });
      const like = within(group).getByRole("button", { name: "Like, 3 people" });
      const love = within(group).getByRole("button", { name: "Love, 1 person" });
      expect(like).toHaveAttribute("aria-pressed", "true");
      expect(love).toHaveAttribute("aria-pressed", "false");
      expect(like).toHaveTextContent("3");
      // Off: a pill on the surface with a border edge. On: the accent tint with an accent edge.
      for (const pill of [like, love]) {
        expect(pill.className).toMatch(/\bh-6!/);
        expect(pill.className).toMatch(/\bbg-surface\b/);
        expect(pill.className).toMatch(/\bborder-border\b/);
        expect(pill.className).toMatch(/aria-pressed:bg-accent-subtle!/);
        expect(pill.className).toMatch(/aria-pressed:border-accent\b/);
      }
      expect(reactionName("Like", 0)).toBe("Like, 0 people");
    });

    it("calls onReactionChange with the new state on click, Enter and Space, and shows the focus ring", async () => {
      const user = userEvent.setup();
      const onReactionChange = vi.fn();
      renderIn(
        <Bubble reactions={reactions} onReactionChange={onReactionChange}>
          Theme published.
        </Bubble>,
      );
      await user.tab();
      const like = screen.getByRole("button", { name: "Like, 3 people" });
      expect(like).toHaveFocus();
      expect(like.className).toMatch(/focus-visible:shadow-focus-ring/);
      await user.keyboard("{Enter}");
      expect(onReactionChange).toHaveBeenLastCalledWith("like", false);
      await user.tab();
      await user.keyboard(" ");
      expect(onReactionChange).toHaveBeenLastCalledWith("love", true);
      await user.click(screen.getByRole("button", { name: "Love, 1 person" }));
      expect(onReactionChange).toHaveBeenCalledTimes(3);
    });

    it("updates a reaction's count and name when the app stores the change", async () => {
      const user = userEvent.setup();
      renderIn(<BubbleReactionsDemo />);
      await user.click(screen.getByRole("button", { name: "Love, 1 person" }));
      expect(screen.getByRole("button", { name: "Love, 2 people" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await user.click(screen.getByRole("button", { name: "Like, 3 people" }));
      expect(screen.getByRole("button", { name: "Like, 2 people" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    });

    it("folds text longer than collapseAfter lines behind Show more, and opens it", async () => {
      const user = userEvent.setup();
      textHeights(160, 80);
      const { container } = renderIn(<Bubble collapseAfter={4}>A long note</Bubble>);
      const text = container.querySelector("[data-slot=bubble-text]") as HTMLElement;
      expect(text.className).toMatch(/line-clamp-\(--bubble-lines\)/);
      expect(text.style.getPropertyValue("--bubble-lines")).toBe("4");
      const more = screen.getByRole("button", { name: "Show more" });
      expect(more).toHaveAttribute("aria-expanded", "false");
      expect(more).toHaveAttribute("aria-controls", text.id);
      await user.click(more);
      expect(text.className).not.toMatch(/line-clamp/);
      expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    it("shows no Show more when the text fits, and never folds without collapseAfter", () => {
      textHeights(80, 80);
      const fits = renderIn(<Bubble collapseAfter={4}>Short</Bubble>);
      expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
      fits.unmount();
      vi.restoreAllMocks();
      textHeights(400, 80);
      const { container } = renderIn(<Bubble>A long note</Bubble>);
      expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
      expect(container.querySelector("[data-slot=bubble-text]")?.className ?? "").not.toMatch(
        /line-clamp/,
      );
    });

    it("is never wider than 80% of the thread", () => {
      for (const variant of ["default", "primary", "outline", "ghost"] as const) {
        const { container, unmount } = renderIn(<Bubble variant={variant}>Hello</Bubble>);
        expect(root(container).className).toMatch(/max-w-\[80%\]/);
        unmount();
      }
    });

    it("has no axe violations on the demo and the states sheet", async () => {
      const demo = renderIn(<BubbleDemo />);
      expect((await axe(demo.container)).violations).toEqual([]);
      demo.unmount();
      const sheet = renderIn(<BubbleStates />);
      expect((await axe(sheet.container)).violations).toEqual([]);
    });
  },
);
