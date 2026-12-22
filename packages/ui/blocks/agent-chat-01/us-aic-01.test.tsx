import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  expectAiUsesMatchImports,
  expectNoAxeIssues,
  primitiveNames,
  renderWith,
} from "../../test/ai-blocks";
import { AgentChat01 } from "./agent-chat-01";

const chatList = () => screen.getByRole("navigation", { name: "Chats" });
const titles = () =>
  within(chatList())
    .getAllByRole("link")
    .map((link) => link.textContent);

describe.each(primitiveNames)("US-AIC-01 Lay out an agent chat with history (%s)", (name) => {
  it("shows the app name, New chat, the search with its keys, then the chats by age", async () => {
    const { container } = renderWith(name, <AgentChat01 />);
    const list = chatList();
    const order = [
      within(list).getByText("Acme Assistant"),
      within(list).getByRole("button", { name: "New chat" }),
      within(list).getByRole("searchbox", { name: "Search chats" }),
      within(list).getByText("K"),
      within(list).getByRole("group", { name: "Today" }),
      within(list).getByRole("group", { name: "Previous 7 days" }),
      within(list).getByRole("group", { name: "Older" }),
    ];
    for (let at = 1; at < order.length; at++) {
      expect(
        (order[at - 1] as Node).compareDocumentPosition(order[at] as Node) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(within(list).getByText("Previous 7 days")).toHaveClass("uppercase");
    expect(titles()).toEqual([
      "Build a customers page",
      "Fix dark mode contrast",
      "Turmeric theme ideas",
      "Migrate dialog to Base UI",
      "Pricing page copy",
      "Onboarding checklist",
    ]);
    await expectNoAxeIssues(container);
  });

  it("marks the current chat's row, and only that one", () => {
    renderWith(name, <AgentChat01 />);
    const current = within(chatList())
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual(["Build a customers page"]);
  });

  it("keeps the chats whose title has the words, hides empty groups and says when none match", async () => {
    const user = userEvent.setup();
    renderWith(name, <AgentChat01 />);
    const search = screen.getByRole("searchbox", { name: "Search chats" });
    await user.type(search, "THEME");
    expect(titles()).toEqual(["Turmeric theme ideas"]);
    expect(screen.queryByRole("group", { name: "Today" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Older" })).toBeNull();
    await user.type(search, "x");
    expect(within(chatList()).getByRole("status")).toHaveTextContent("No chats match “THEMEx”.");
    await user.keyboard("{Escape}");
    expect(search).toHaveValue("");
    expect(titles()).toHaveLength(6);
  });

  it("goes to the search with Ctrl K from the prompt, but not from a dialog over the page", async () => {
    const user = userEvent.setup();
    renderWith(
      name,
      <>
        <AgentChat01 />
        <div role="dialog" aria-label="Over it">
          <input aria-label="Elsewhere" />
        </div>
      </>,
    );
    const search = screen.getByRole("searchbox", { name: "Search chats" });
    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.keyboard("{Control>}k{/Control}");
    expect(search).toHaveFocus();
    await user.click(screen.getByRole("textbox", { name: "Elsewhere" }));
    await user.keyboard("{Control>}k{/Control}");
    expect(search).not.toHaveFocus();
  });

  it("shows the title, View run details for the last reply's run, and Share", async () => {
    const user = userEvent.setup();
    const onOpenRun = vi.fn();
    const onShare = vi.fn();
    renderWith(name, <AgentChat01 onOpenRun={onOpenRun} onShare={onShare} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Build a customers page");
    await user.click(screen.getByRole("button", { name: "View run details" }));
    expect(onOpenRun).toHaveBeenCalledWith("run-customers");
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(onShare).toHaveBeenCalledWith("customers-page");
  });

  it("hides Share without onShare", () => {
    renderWith(name, <AgentChat01 />);
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("calls onNewChat and puts the focus in the prompt", async () => {
    const user = userEvent.setup();
    const onNewChat = vi.fn();
    renderWith(name, <AgentChat01 onNewChat={onNewChat} />);
    await user.click(screen.getByRole("button", { name: "New chat" }));
    expect(onNewChat).toHaveBeenCalledOnce();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("puts the focus in the prompt once it is on again, when New chat left a waiting step", async () => {
    const user = userEvent.setup();
    const { rerender } = renderWith(name, <AgentChat01 status="awaiting-approval" />);
    await user.click(screen.getByRole("button", { name: "New chat" }));
    expect(screen.getByRole("textbox", { name: "Message" })).toBeDisabled();
    rerender(<AgentChat01 status="ready" messages={[]} />);
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("tells the app which chat was picked, and leaves a new tab to the browser", () => {
    const onSelectChat = vi.fn();
    renderWith(name, <AgentChat01 onSelectChat={onSelectChat} />);
    const chat = screen.getByRole("link", { name: "Pricing page copy" });
    expect(fireEvent.click(chat)).toBe(false);
    expect(onSelectChat).toHaveBeenCalledWith("pricing");
    fireEvent.click(chat, { metaKey: true });
    expect(onSelectChat).toHaveBeenCalledOnce();
  });

  it.each([
    [true, true, true],
    ["chats", true, false],
    ["conversation", false, true],
    [false, false, false],
  ] as const)(
    "with loading %s, shows skeletons for the chats: %s, the messages: %s",
    (loading, chats, messages) => {
      renderWith(name, <AgentChat01 loading={loading} />);
      expect(within(chatList()).queryAllByRole("link")).toHaveLength(chats ? 0 : 6);
      expect(within(chatList()).queryByText("Loading chats") !== null).toBe(chats);
      const log = screen.getByRole("log");
      expect(within(log).queryByText("Loading the conversation") !== null).toBe(messages);
      expect(within(log).queryByText(/Add a customers table/) === null).toBe(messages);
    },
  );

  it("opens the thread with a Today separator and says when there are no chats", () => {
    renderWith(name, <AgentChat01 chats={[]} />);
    expect(screen.getByRole("separator", { name: "Today" })).toBeInTheDocument();
    expect(within(chatList()).getByText("No chats yet.")).toBeVisible();
  });

  it("shows a long title whole in a tooltip when its row cuts it", async () => {
    const user = userEvent.setup();
    const title = "Move the whole billing area to the new layout, one page at a time";
    const width = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(400);
    renderWith(name, <AgentChat01 chats={[{ id: "long", title, period: "today" }]} />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("link", { name: title })).toHaveFocus();
    expect(await screen.findAllByText(title)).not.toHaveLength(1);
    width.mockRestore();
  });
});

describe("US-AIC-01 item", () => {
  it("lists what it imports in uses", async () => {
    await expectAiUsesMatchImports("agent-chat-01");
  });
});
