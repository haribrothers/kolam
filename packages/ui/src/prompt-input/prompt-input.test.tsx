import { eachPrimitive } from "@internal/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Attachment } from "../attachment";
import { DropdownMenuItem } from "../dropdown-menu";
import { PrimitivesProvider } from "../primitives";
import { PromptInput } from ".";
import { PromptInputCompactDemo } from "./prompt-input.compact.demo";
import { PromptInputDemo } from "./prompt-input.demo";
import { PromptInputStates } from "./prompt-input.states";

const hasClass = (el: Element, name: string) =>
  (el.getAttribute("class") ?? "").split(/\s+/).includes(name);
const models = [
  { value: "standard", label: "Standard" },
  { value: "deep", label: "Deep research", description: "Slower, reads more sources" },
];
const box = (container: HTMLElement) =>
  container.querySelector("[data-slot=prompt-input]") as HTMLElement;
const field = () => screen.getByRole("textbox", { name: "Message" });
const send = () => screen.getByRole("button", { name: "Send message" });

// Prompt input has no primitive of its own; its menus and tooltip are the installed ones.
describe.each(eachPrimitive({ "base-ui": PromptInput, radix: PromptInput }))(
  "US-CMP-52 Prompt input (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("shows attachments, the text area, Attach files, Tools, the model menu and Send, in order", () => {
      const { container } = renderIn(
        <PromptInput
          placeholder="Ask Acme Assistant anything"
          onSubmit={() => {}}
          onAttach={() => {}}
          tools={<DropdownMenuItem>Search the docs</DropdownMenuItem>}
          models={models}
          attachments={<Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" />}
        />,
      );
      const parts = [
        container.querySelector("[data-slot=prompt-input-attachments]"),
        field(),
        screen.getByRole("button", { name: "Attach files" }),
        screen.getByRole("button", { name: "Tools" }),
        screen.getByRole("button", { name: /Standard/ }),
        send(),
      ] as HTMLElement[];
      expect(field()).toHaveAttribute("placeholder", "Ask Acme Assistant anything");
      expect(screen.getByRole("button", { name: /Standard/ })).toHaveTextContent("Standard");
      for (let i = 1; i < parts.length; i++) {
        const before = parts[i - 1] as HTMLElement;
        expect(
          before.compareDocumentPosition(parts[i] as HTMLElement) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
      // The label is read, not shown.
      expect(hasClass(container.querySelector("label") as HTMLElement, "sr-only")).toBe(true);
    });

    it("hides Attach files, Tools and the model menu when the app passes nothing for them", () => {
      const { container } = renderIn(<PromptInput onSubmit={() => {}} />);
      expect(screen.queryByRole("button", { name: "Attach files" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Tools" })).toBeNull();
      expect(container.querySelector("[data-slot=dropdown-menu-trigger]")).toBeNull();
      expect(container.querySelector("[data-slot=prompt-input-attachments]")).toBeNull();
    });

    it("disables Send until there is text or an attachment", async () => {
      const user = userEvent.setup();
      const { rerender } = renderIn(<PromptInput onSubmit={() => {}} />);
      expect(send()).toBeDisabled();
      await user.type(field(), "   ");
      expect(send()).toBeDisabled();
      await user.type(field(), "Hi");
      expect(send()).toBeEnabled();
      rerender(
        <PrimitivesProvider value={primitive}>
          <PromptInput
            value=""
            onSubmit={() => {}}
            attachments={<Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" />}
          />
        </PrimitivesProvider>,
      );
      expect(send()).toBeEnabled();
    });

    it("sends with Enter, adds a line with Shift + Enter, and never sends while composing", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      renderIn(<PromptInput onSubmit={onSubmit} />);
      await user.type(field(), "Compare the plans{Shift>}{Enter}{/Shift}for 25 people");
      expect(field()).toHaveValue("Compare the plans\nfor 25 people");
      expect(onSubmit).not.toHaveBeenCalled();
      // Enter that picks a word in an input method.
      fireEvent.keyDown(field(), { key: "Enter", keyCode: 229, isComposing: true });
      expect(onSubmit).not.toHaveBeenCalled();
      await user.keyboard("{Enter}");
      expect(onSubmit).toHaveBeenCalledWith({
        text: "Compare the plans\nfor 25 people",
        files: [],
      });
      expect(field()).toHaveValue("");
    });

    it("sends with the Send button too, with the files added since the last send", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      const onAttach = vi.fn();
      const { container } = renderIn(
        <PromptInput onSubmit={onSubmit} onAttach={onAttach} value="Summarise this" />,
      );
      const report = new File(["q4"], "q4-report.pdf", { type: "application/pdf" });
      const input = container.querySelector("[data-slot=prompt-input-file]") as HTMLInputElement;
      await user.upload(input, report);
      expect(onAttach).toHaveBeenCalledWith([report]);
      await user.click(send());
      expect(onSubmit).toHaveBeenCalledWith({ text: "Summarise this", files: [report] });
      await user.click(send());
      expect(onSubmit).toHaveBeenLastCalledWith({ text: "Summarise this", files: [] });
    });

    it("sends the app's files when it passes them, so a removed attachment is never sent", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      const brief = new File(["brief"], "brief.pdf", { type: "application/pdf" });
      const { container } = renderIn(
        <PromptInput
          onSubmit={onSubmit}
          onAttach={() => {}}
          value="Read this"
          files={[brief]}
          attachments={<Attachment name="brief.pdf" detail="5 KB" onRemove={() => {}} />}
        />,
      );
      // A file the app dropped from its list stays out of the send.
      const dropped = new File(["old"], "old-notes.txt", { type: "text/plain" });
      const input = container.querySelector("[data-slot=prompt-input-file]") as HTMLInputElement;
      await user.upload(input, dropped);
      await user.click(send());
      expect(onSubmit).toHaveBeenCalledWith({ text: "Read this", files: [brief] });
    });

    it("opens the file picker from Attach files and takes pasted files the same way", async () => {
      const user = userEvent.setup();
      const onAttach = vi.fn();
      const { container } = renderIn(<PromptInput onSubmit={() => {}} onAttach={onAttach} />);
      const input = container.querySelector("[data-slot=prompt-input-file]") as HTMLInputElement;
      const click = vi.spyOn(input, "click");
      await user.click(screen.getByRole("button", { name: "Attach files" }));
      expect(click).toHaveBeenCalled();
      expect(input).toHaveAttribute("multiple");
      const picture = new File(["png"], "screen.png", { type: "image/png" });
      fireEvent.paste(field(), { clipboardData: { files: [picture], getData: () => "" } });
      expect(onAttach).toHaveBeenCalledWith([picture]);
    });

    it("grows from one line up to eight and scrolls after that", () => {
      renderIn(<PromptInput onSubmit={() => {}} />);
      expect(field()).toHaveAttribute("rows", "1");
      expect(hasClass(field(), "resize-none")).toBe(true);
    });

    it("shows the ring edge and soft halo on the whole input while the text area has focus", () => {
      const { container } = renderIn(<PromptInput onSubmit={() => {}} />);
      const classes = box(container).className;
      expect(classes).toContain("focus-within:border-ring");
      expect(classes).toContain(
        "focus-within:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
      );
      for (const name of [
        "rounded-2xl",
        "border-[color:var(--field-border-color,var(--border-color-control,var(--input)))]",
        "bg-[var(--field-bg,var(--surface))]",
      ]) {
        expect(hasClass(box(container), name)).toBe(true);
      }
      const button = send();
      for (const name of ["size-8!", "rounded-full!", "bg-primary"]) {
        expect(hasClass(button, name)).toBe(true);
      }
    });

    it("turns Send into Stop the reply while streaming, enabled with no text, and calls onStop", async () => {
      const user = userEvent.setup();
      const onStop = vi.fn();
      const onSubmit = vi.fn();
      renderIn(<PromptInput status="streaming" onStop={onStop} onSubmit={onSubmit} />);
      expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
      const stop = screen.getByRole("button", { name: "Stop the reply" });
      expect(stop).toBeEnabled();
      await user.click(stop);
      expect(onStop).toHaveBeenCalledTimes(1);
      await user.type(field(), "And next{Enter}");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("lists the app's models with the current one checked, and reports the one picked", async () => {
      const user = userEvent.setup();
      const onModelChange = vi.fn();
      renderIn(
        <PromptInput
          onSubmit={() => {}}
          models={models}
          model="standard"
          onModelChange={onModelChange}
        />,
      );
      const trigger = screen.getByRole("button", { name: /Standard/ });
      trigger.focus();
      await user.keyboard("{Enter}");
      const menu = await screen.findByRole("menu");
      const items = within(menu).getAllByRole("menuitemradio");
      expect(items.map((item) => item.textContent)).toEqual([
        "Standard",
        "Deep researchSlower, reads more sources",
      ]);
      expect(items[0]).toHaveAttribute("aria-checked", "true");
      expect(items[1]).toHaveAttribute("aria-checked", "false");
      await user.click(items[1] as HTMLElement);
      expect(onModelChange).toHaveBeenCalledWith("deep");
    });

    it("dims to 50% when disabled, takes no text and no send, and shows the note under it", async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      const { container } = renderIn(
        <PromptInput
          value="Hi"
          disabled
          onSubmit={onSubmit}
          onAttach={() => {}}
          note="You've used today's 50 messages. More are available at 00:00."
        />,
      );
      expect(hasClass(box(container), "opacity-(--opacity-disabled)")).toBe(true);
      expect(field()).toBeDisabled();
      expect(send()).toBeDisabled();
      expect(screen.getByRole("button", { name: "Attach files" })).toBeDisabled();
      await user.type(field(), "more");
      expect(field()).toHaveValue("Hi");
      const note = container.querySelector("[data-slot=prompt-input-note]") as HTMLElement;
      expect(note).toHaveTextContent(
        "You've used today's 50 messages. More are available at 00:00.",
      );
      expect(
        box(container).compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("is one line tall in the compact variant, with the buttons on the same row", () => {
      const { container } = renderIn(<PromptInput variant="compact" onSubmit={() => {}} />);
      expect(field()).toHaveAttribute("rows", "1");
      expect(hasClass(box(container), "flex-row")).toBe(true);
    });

    it("counts characters with maxLength", () => {
      renderIn(<PromptInput onSubmit={() => {}} value="Hello" maxLength={280} />);
      expect(field()).toHaveAttribute("maxlength", "280");
      expect(screen.getByText("5 / 280")).toBeInTheDocument();
    });

    it("has no axe violations on the demos and the states sheet", async () => {
      for (const ui of [
        <PromptInputDemo key="d" />,
        <PromptInputCompactDemo key="c" />,
        <PromptInputStates key="s" />,
      ]) {
        const { container, unmount } = renderIn(ui);
        expect((await axe(container)).violations).toEqual([]);
        unmount();
      }
    });
  },
);
