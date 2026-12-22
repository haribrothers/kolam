import { eachPrimitive } from "@internal/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { warmHighlighter } from "../../test/highlighter";
import { PrimitivesProvider } from "../primitives";
import { Message } from ".";
import { MessageDemo } from "./message.demo";
import { MessageStates } from "./message.states";
import { safeUrl } from "./styles";

const root = (container: HTMLElement) =>
  container.querySelector("[data-slot=message]") as HTMLElement;
const contentOf = (container: HTMLElement) =>
  container.querySelector("[data-slot=message-content]") as HTMLElement;
/** Resolves once the Markdown parser has loaded and rendered the content. */
const parsed = (container: HTMLElement) =>
  waitFor(() => {
    const content = container.querySelector<HTMLElement>(
      "[data-slot=message-content][data-markdown]",
    );
    if (!content) throw new Error("still plain text");
    return content;
  });

describe("US-CMP-45 Message before the Markdown parser loads", () => {
  it("shows the source as plain text at once, then renders it as Markdown", async () => {
    const { container } = render(
      <Message role="assistant" name="Acme Assistant" content="You use **8** seats." />,
    );
    expect(contentOf(container)).not.toHaveAttribute("data-markdown");
    expect(contentOf(container)).toHaveTextContent("You use **8** seats.");
    expect(contentOf(container).querySelector("strong")).toBeNull();
    const content = await parsed(container);
    expect(content.querySelector("strong")).toHaveTextContent("8");
    expect(content).toHaveTextContent("You use 8 seats.");
  });

  it("keeps only http, https and mailto URLs", () => {
    expect(safeUrl("https://kolamui.com/docs")).toBe("https://kolamui.com/docs");
    expect(safeUrl("http://example.com")).toBe("http://example.com");
    expect(safeUrl(" MAILTO:support@example.com ")).toBe("MAILTO:support@example.com");
    for (const url of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "java\nscript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "//example.com",
      "/docs",
      "#top",
      "",
      undefined,
    ]) {
      expect(safeUrl(url), String(url)).toBeNull();
    }
  });
});

beforeAll(() => warmHighlighter(), 120_000);

// Message has no primitive of its own; its tooltips and avatar are the installed ones.
describe.each(eachPrimitive({ "base-ui": Message, radix: Message }))(
  "US-CMP-45 Message (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("shows an assistant turn with its avatar, name, time and content flat, up to 720 px wide", async () => {
      const { container } = renderIn(
        <Message
          role="assistant"
          name="Acme Assistant"
          time="10:42"
          content="Your plan includes 10 seats."
        />,
      );
      const message = root(container);
      expect(message).toHaveAttribute("data-role", "assistant");
      expect(message.querySelector("[data-slot=message-avatar] [data-slot=avatar]")).not.toBeNull();
      expect(message.querySelector("[data-slot=message-name]")).toHaveTextContent("Acme Assistant");
      expect(message.querySelector("[data-slot=message-time]")).toHaveTextContent("10:42");
      expect(await parsed(container)).toHaveTextContent("Your plan includes 10 seats.");
      // Flat: no bubble around an assistant's content, and at most 720 px wide.
      expect(message.querySelector("[data-slot=bubble]")).toBeNull();
      expect(message.className).toMatch(/\bmax-w-180\b/);
      expect(message.className).toMatch(/\bw-full\b/);
    });

    it("takes the app's own avatar", () => {
      const { container } = renderIn(
        <Message role="assistant" name="Acme Assistant" avatar={<span data-testid="logo" />} />,
      );
      expect(screen.getByTestId("logo")).toBeInTheDocument();
      expect(container.querySelector("[data-slot=avatar]")).toBeNull();
    });

    it("puts a user turn in a bubble at the end, with no avatar", async () => {
      const { container } = renderIn(
        <Message role="user" content="How many seats are left on our Team plan?" />,
      );
      const bubble = container.querySelector("[data-slot=bubble]") as HTMLElement;
      expect(bubble).toHaveAttribute("data-align", "end");
      expect(bubble).toHaveAttribute("data-variant", "default");
      expect(bubble).toHaveTextContent("How many seats are left on our Team plan?");
      expect(bubble.querySelector("[data-slot=bubble-content]")?.className).toMatch(
        /\bbg-muted\b.*\brounded-ee-xs\b|\brounded-ee-xs\b.*\bbg-muted\b/,
      );
      expect(container.querySelector("[data-slot=message-avatar]")).toBeNull();
      expect(container.querySelector("[data-slot=avatar]")).toBeNull();
    });

    it("shows Copy reply, Try again and Good reply on a finished assistant message, on hover and focus", () => {
      const { container } = renderIn(
        <Message
          role="assistant"
          name="Acme Assistant"
          content="The theme is published."
          onRetry={() => undefined}
          onFeedback={() => undefined}
        />,
      );
      const actions = container.querySelector("[data-slot=message-actions]") as HTMLElement;
      expect(
        within(actions)
          .getAllByRole("button")
          .map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Copy reply", "Try again", "Good reply"]);
      // Hidden until the pointer is over the message or focus is inside it.
      expect(actions.className).toMatch(/\bopacity-0\b/);
      expect(actions.className).toMatch(/group-hover\/message:opacity-100/);
      expect(actions.className).toMatch(/group-focus-within\/message:opacity-100/);
      expect(root(container).className).toMatch(/group\/message/);
      for (const button of within(actions).getAllByRole("button")) {
        expect(button).not.toHaveAttribute("tabindex", "-1");
      }
    });

    it("shows only Copy reply without onRetry and onFeedback", () => {
      const { container } = renderIn(<Message role="assistant" content="Done." />);
      const actions = container.querySelector("[data-slot=message-actions]") as HTMLElement;
      expect(within(actions).getAllByRole("button")).toHaveLength(1);
      expect(within(actions).getByRole("button", { name: "Copy reply" })).toBeInTheDocument();
    });

    it("shows Edit message and Copy message on a user message with onEdit", async () => {
      const user = userEvent.setup();
      const onEdit = vi.fn();
      const { container } = renderIn(
        <Message role="user" content="Make the accent a little warmer." onEdit={onEdit} />,
      );
      const actions = container.querySelector("[data-slot=message-actions]") as HTMLElement;
      expect(
        within(actions)
          .getAllByRole("button")
          .map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Edit message", "Copy message"]);
      await user.click(screen.getByRole("button", { name: "Edit message" }));
      expect(onEdit).toHaveBeenCalledTimes(1);
    });

    it("skips the message on Tab and lands on its first action, which shows", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(
        <>
          <button type="button">Before</button>
          <Message
            role="assistant"
            name="Acme Assistant"
            content="The theme is published."
            onRetry={() => undefined}
            onFeedback={() => undefined}
          />
        </>,
      );
      await user.tab();
      expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
      await user.tab();
      const copy = screen.getByRole("button", { name: "Copy reply" });
      expect(copy).toHaveFocus();
      expect(root(container)).not.toHaveAttribute("tabindex");
      expect(root(container).contains(document.activeElement)).toBe(true);
      const actions = container.querySelector("[data-slot=message-actions]") as HTMLElement;
      expect(actions.className).toMatch(/focus-within:opacity-100/);
      await user.tab();
      expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Good reply" })).toHaveFocus();
    });

    it("names each action in a tooltip on keyboard focus", async () => {
      const user = userEvent.setup();
      renderIn(<Message role="assistant" content="Done." onRetry={() => undefined} />);
      await user.tab();
      await user.tab();
      expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
      await waitFor(() =>
        expect(document.querySelector("[data-slot=tooltip]")).toHaveTextContent("Try again"),
      );
    });

    it("copies the Markdown source", async () => {
      const user = userEvent.setup();
      const source = "Your plan includes **10 seats**.\n\n- Team\n- Business";
      renderIn(<Message role="assistant" content={source} />);
      await user.click(screen.getByRole("button", { name: "Copy reply" }));
      expect(await navigator.clipboard.readText()).toBe(source);
    });

    it("calls onRetry, and toggles Good reply with aria-pressed", async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      const onFeedback = vi.fn();
      renderIn(
        <Message role="assistant" content="Done." onRetry={onRetry} onFeedback={onFeedback} />,
      );
      await user.click(screen.getByRole("button", { name: "Try again" }));
      expect(onRetry).toHaveBeenCalledTimes(1);
      const good = screen.getByRole("button", { name: "Good reply" });
      expect(good).toHaveAttribute("aria-pressed", "false");
      await user.click(good);
      expect(good).toHaveAttribute("aria-pressed", "true");
      expect(onFeedback).toHaveBeenLastCalledWith("good");
      await user.click(good);
      expect(good).toHaveAttribute("aria-pressed", "false");
      expect(onFeedback).toHaveBeenLastCalledWith(null);
    });

    it("replaces the default actions with the app's own", () => {
      renderIn(
        <Message
          role="assistant"
          content="Done."
          onRetry={() => undefined}
          actions={<button type="button">Share reply</button>}
        />,
      );
      expect(screen.getByRole("button", { name: "Share reply" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Copy reply" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    });

    it("shows a blinking caret after the last word while streaming, and hides the actions", async () => {
      const { container, rerender } = renderIn(
        <Message
          role="assistant"
          streaming
          content="Here are the three biggest changes since last week"
          onRetry={() => undefined}
          onFeedback={() => undefined}
        />,
      );
      const content = await parsed(container);
      const caret = content.querySelector("[data-slot=message-caret]") as HTMLElement;
      // The caret is the last thing in the paragraph, right after the last word.
      const paragraph = content.querySelector("p") as HTMLElement;
      expect(paragraph.lastElementChild).toBe(caret);
      expect(caret.previousSibling?.textContent).toMatch(/last week$/);
      expect(caret).toHaveAttribute("aria-hidden", "true");
      expect(caret.className).toMatch(/animate-\[kolam-caret_/);
      // With reduced motion it stays lit instead of blinking.
      expect(caret.className).toMatch(/motion-reduce:animate-none/);
      expect(container.querySelector("[data-slot=message-actions]")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();

      rerender(
        <PrimitivesProvider value={primitive}>
          <Message
            role="assistant"
            streaming
            content={"Here are the changes:\n\n- Seats\n- A warmer accent"}
            onRetry={() => undefined}
          />
        </PrimitivesProvider>,
      );
      await waitFor(() => {
        const item = [...content.querySelectorAll("li")].at(-1) as HTMLElement;
        expect(item).toHaveTextContent("A warmer accent");
        expect(item.querySelector("[data-slot=message-caret]")).not.toBeNull();
      });
      expect(content.querySelectorAll("[data-slot=message-caret]")).toHaveLength(1);

      rerender(
        <PrimitivesProvider value={primitive}>
          <Message role="assistant" content="Done." onRetry={() => undefined} />
        </PrimitivesProvider>,
      );
      await waitFor(() => expect(content.querySelector("[data-slot=message-caret]")).toBeNull());
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    });

    it("shows an error with an alert icon in the danger colour and a Try again button", async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      const { container } = renderIn(
        <Message
          role="assistant"
          name="Acme Assistant"
          error="Couldn't finish this reply. The connection dropped."
          onRetry={onRetry}
        />,
      );
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Couldn't finish this reply. The connection dropped.");
      expect(alert.querySelector("svg")).not.toBeNull();
      expect(alert.className).toMatch(/\btext-danger-text\b/);
      expect(container.querySelector("[data-slot=message-actions]")).toBeNull();
      await user.click(screen.getByRole("button", { name: "Try again" }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it("shows raw HTML as escaped text and creates no element from it", async () => {
      const onerror = vi.fn();
      Object.assign(window, { hacked: onerror });
      const { container } = renderIn(
        <Message
          role="assistant"
          content={
            'Before <img src=x onerror="window.hacked()"> after\n\n<script>window.hacked()</script>\n\n<iframe src="https://example.com"></iframe>'
          }
        />,
      );
      const content = await parsed(container);
      expect(content.querySelector("img, script, iframe")).toBeNull();
      expect(content).toHaveTextContent('<img src=x onerror="window.hacked()">');
      expect(content).toHaveTextContent("<script>window.hacked()</script>");
      expect(content).toHaveTextContent('<iframe src="https://example.com"></iframe>');
      expect(onerror).not.toHaveBeenCalled();
    });

    it("shows a javascript: link as plain text and keeps http, https and mailto links", async () => {
      const { container } = renderIn(
        <Message
          role="assistant"
          content={
            "[run](javascript:alert(1)) [data](data:text/html,hi) [docs](https://kolamui.com/docs) [old](http://example.com) [mail](mailto:support@example.com) [page](/pricing)"
          }
        />,
      );
      const content = await parsed(container);
      const links = [...content.querySelectorAll("a")];
      expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
        ["docs", "https://kolamui.com/docs"],
        ["old", "http://example.com"],
        ["mail", "mailto:support@example.com"],
      ]);
      for (const link of links) expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(content).toHaveTextContent("run");
      expect(content).toHaveTextContent("data");
      expect(content).toHaveTextContent("page");
      expect(content.innerHTML).not.toMatch(/javascript:/i);
    });

    it("shows a remote image as a link named by its alt text, unless allowImage allows it", async () => {
      const markdown = "![Seat usage chart](https://example.com/seats.png)";
      const { container, unmount } = renderIn(<Message role="assistant" content={markdown} />);
      const content = await parsed(container);
      // No <img>, so no request goes to the URL.
      expect(content.querySelector("img")).toBeNull();
      const link = within(content).getByRole("link", { name: "Seat usage chart" });
      expect(link).toHaveAttribute("href", "https://example.com/seats.png");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      unmount();

      const allowImage = vi.fn((url: string) => url.startsWith("https://example.com/"));
      const allowed = renderIn(
        <Message
          role="assistant"
          content={`${markdown}\n\n![Other](https://tracker.example.net/pixel.png)\n\n![Bad](javascript:alert(1))`}
          allowImage={allowImage}
        />,
      );
      const shown = await parsed(allowed.container);
      const images = [...shown.querySelectorAll("img")];
      expect(images).toHaveLength(1);
      expect(images[0]).toHaveAttribute("src", "https://example.com/seats.png");
      expect(images[0]).toHaveAttribute("alt", "Seat usage chart");
      expect(within(shown).getByRole("link", { name: "Other" })).toHaveAttribute(
        "href",
        "https://tracker.example.net/pixel.png",
      );
      expect(shown).toHaveTextContent("Bad");
      expect(allowImage).not.toHaveBeenCalledWith(expect.stringMatching(/^javascript:/));
    });

    it("renders a fenced code block as a code block in the fence's language", async () => {
      const { container } = renderIn(
        <Message
          role="assistant"
          content={
            'Use it:\n\n```tsx\nimport { Button } from "@/components/ui/button";\n```\n\nand `inline` code.'
          }
        />,
      );
      const content = await parsed(container);
      const block = content.querySelector("[data-slot=code-block]") as HTMLElement;
      expect(block).not.toBeNull();
      expect(block.querySelector("pre")).toHaveTextContent(
        'import { Button } from "@/components/ui/button";',
      );
      expect(within(block).getByRole("button", { name: "Copy code" })).toBeInTheDocument();
      // The fence's language reaches the highlighter: the keyword takes the keyword colour.
      const keyword = await waitFor(
        () => {
          const span = [...block.querySelectorAll<HTMLElement>("pre span[style]")].find(
            (element) => element.textContent === "import",
          );
          if (!span) throw new Error("not highlighted yet");
          return span;
        },
        // The highlighter is already loaded (warmHighlighter), so colouring takes a moment.
        { timeout: 5_000 },
      );
      expect(keyword.style.color).toBe("var(--shiki-token-keyword)");
      // Inline code stays inline.
      expect(content.querySelectorAll("[data-slot=code-block]")).toHaveLength(1);
      expect(content.querySelector("p code")).toHaveTextContent("inline");
    });

    it("renders tables, lists and strikethrough from GitHub-flavoured Markdown", async () => {
      const { container } = renderIn(
        <Message
          role="assistant"
          content={"| Plan | Seats |\n| --- | --- |\n| Team | 10 |\n\n- [x] Done\n\n~~old~~"}
        />,
      );
      const content = await parsed(container);
      expect(within(content).getByRole("table")).toHaveTextContent("Team");
      expect(content.querySelector("del")).toHaveTextContent("old");
    });

    it("renders a system turn as centred muted text with no avatar or actions", () => {
      const { container } = renderIn(
        <Message role="system" content="Asha Kumar joined the chat" onRetry={() => undefined} />,
      );
      const message = root(container);
      expect(message).toHaveAttribute("data-role", "system");
      expect(message.className).toMatch(/\bjustify-center\b/);
      expect(message.className).toMatch(/\btext-center\b/);
      expect(message.className).toMatch(/\btext-muted-foreground\b/);
      expect(message).toHaveTextContent("Asha Kumar joined the chat");
      expect(container.querySelector("[data-slot=avatar]")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("shows the attachments and trace slots", () => {
      renderIn(
        <Message
          role="assistant"
          content="Done."
          attachments={<span data-testid="file">q4-report.pdf</span>}
          trace={<ol data-testid="steps" />}
        />,
      );
      expect(screen.getByTestId("file").parentElement).toHaveAttribute(
        "data-slot",
        "message-attachments",
      );
      expect(screen.getByTestId("steps")).toBeInTheDocument();
    });

    it("keeps the actions in view with showActions, and in reach of touch and keyboard without it", async () => {
      const actions = (container: HTMLElement) =>
        container.querySelector("[data-slot=message-actions]") as HTMLElement;
      const always = renderIn(<Message role="assistant" content="Done." showActions="always" />);
      expect(actions(always.container)).toHaveClass("opacity-100");
      expect(actions(always.container)).not.toHaveClass("opacity-0");
      always.unmount();
      const hover = renderIn(<Message role="assistant" content="Done." />);
      expect(actions(hover.container)).toHaveClass(
        "opacity-0",
        "focus-within:opacity-100",
        "pointer-coarse:opacity-100",
        "[@media(hover:none)]:opacity-100",
      );
      await userEvent.tab();
      expect(screen.getByRole("button", { name: "Copy reply" })).toHaveFocus();
    });

    it("adds Bad reply beside Good reply with feedback both, and one releases the other", async () => {
      const onFeedback = vi.fn();
      renderIn(
        <Message
          role="assistant"
          content="Done."
          feedback="both"
          onFeedback={onFeedback}
          onRetry={() => {}}
        />,
      );
      expect(
        screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Copy reply", "Good reply", "Bad reply", "Try again"]);
      const good = screen.getByRole("button", { name: "Good reply" });
      const bad = screen.getByRole("button", { name: "Bad reply" });
      await userEvent.click(good);
      expect(good).toHaveAttribute("aria-pressed", "true");
      await userEvent.click(bad);
      expect(bad).toHaveAttribute("aria-pressed", "true");
      expect(good).toHaveAttribute("aria-pressed", "false");
      await userEvent.click(bad);
      expect(onFeedback.mock.calls).toEqual([["good"], ["bad"], [null]]);
    });

    it("has no axe violations on the demo and the states sheet", async () => {
      const demo = renderIn(<MessageDemo />);
      await parsed(demo.container);
      expect((await axe(demo.container)).violations).toEqual([]);
      demo.unmount();
      const sheet = renderIn(<MessageStates />);
      await parsed(sheet.container);
      expect((await axe(sheet.container)).violations).toEqual([]);
    });
  },
);
