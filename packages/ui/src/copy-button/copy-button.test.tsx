import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CopyButton } from ".";

const value = "npx kolamui add card";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

describe("CopyButton", () => {
  it("puts the exact value on the clipboard on click, Enter and Space", async () => {
    const user = setup();
    const onCopy = vi.fn();
    render(<CopyButton value={value} onCopy={onCopy} />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    const button = screen.getByRole("button", { name: "Copy" });
    await user.click(button);
    expect(await navigator.clipboard.readText()).toBe(value);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(writeText.mock.calls).toEqual([[value], [value], [value]]);
    expect(onCopy).toHaveBeenCalledWith(value);
  });

  it("shows Copied with a check in the success colour for 2 seconds, then returns to idle", async () => {
    const user = setup();
    render(<CopyButton value={value} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    const button = screen.getByRole("button", { name: "Copied" });
    expect(button).toHaveAttribute("data-copied");
    expect(button.className).toMatch(/data-copied:text-success-text/);
    expect(button.querySelector("svg.text-success")).not.toBeNull();
    act(() => vi.advanceTimersByTime(1900));
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("button", { name: "Copy" })).not.toHaveAttribute("data-copied");
  });

  it("swaps a visible label for Copied", async () => {
    const user = setup();
    render(<CopyButton value={value} label="Copy" />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.getByRole("button", { name: "Copied" })).toHaveTextContent("Copied");
  });

  it("announces Copied once through a polite live region", async () => {
    const user = setup();
    render(<CopyButton value={value} />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(status).toHaveTextContent(/^Copied$/);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    // A second copy inside the window leaves the region unchanged, so it is not read again.
    const before = status.innerHTML;
    await user.click(screen.getByRole("button", { name: "Copied" }));
    expect(status.innerHTML).toBe(before);
  });

  it("restarts the 2-second timer when activated again", async () => {
    const user = setup();
    render(<CopyButton value={value} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    act(() => vi.advanceTimersByTime(1500));
    await user.click(screen.getByRole("button", { name: "Copied" }));
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("says it couldn't copy and selects the text when the clipboard rejects", async () => {
    const user = setup();
    render(
      <p>
        <code>{value}</code>
        <CopyButton value={value} />
      </p>,
    );
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("Denied"));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Couldn't copy. The text is selected so you can copy it.",
    );
    expect(window.getSelection()?.toString()).toBe(value);
    // Let the dismiss listeners attach, then Esc hides the message.
    await act(async () => {});
    await user.keyboard("{Escape}");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("selects the value inside a nearby input when copying fails", async () => {
    const user = setup();
    render(
      <div>
        <input aria-label="Install command" readOnly value={value} />
        <CopyButton value={value} variant="inline" />
      </div>,
    );
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("Denied"));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    const input = screen.getByRole("textbox", { name: "Install command" }) as HTMLInputElement;
    expect(input).toHaveFocus();
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, value.length]);
  });

  it("takes the fallback path when there is no clipboard API, showing the text selected", async () => {
    const user = setup();
    render(<CopyButton value={value} />);
    const clipboard = Object.getOwnPropertyDescriptor(window.navigator, "clipboard");
    Object.defineProperty(window.navigator, "clipboard", { value: undefined, configurable: true });
    try {
      await user.click(screen.getByRole("button", { name: "Copy" }));
      const fallback = screen.getByRole("textbox", { name: "Text to copy" }) as HTMLInputElement;
      expect(fallback).toHaveValue(value);
      expect([fallback.selectionStart, fallback.selectionEnd]).toEqual([0, value.length]);
    } finally {
      if (clipboard) Object.defineProperty(window.navigator, "clipboard", clipboard);
    }
  });

  it("is 28 px at sm and 32 px at md, and the inline variant has no border", () => {
    const { rerender } = render(<CopyButton value={value} size="sm" variant="inline" />);
    const button = screen.getByRole("button");
    expect(button.className).toMatch(/\bh-chip\b/);
    expect(button.className).not.toMatch(/\bborder\b/);
    rerender(<CopyButton value={value} />);
    expect(button.className).toMatch(/\bh-control-sm\b/);
    expect(button).toHaveAttribute("type", "button");
  });

  it("has no axe violations", async () => {
    const user = setup();
    const { container } = render(
      <>
        <CopyButton value={value} />
        <CopyButton value={value} label="Copy" />
      </>,
    );
    await user.click(screen.getAllByRole("button")[0] as HTMLElement);
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });
});
