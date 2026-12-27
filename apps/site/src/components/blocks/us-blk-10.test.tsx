// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyInstallButton, CopyInstallIcon } from "./copy-install";

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const click = (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

describe("US-BLK-10 Copy a block's install command", () => {
  it("copies exactly the command from the detail page's button, and says Copied for 2 s", async () => {
    render(<CopyInstallButton name="hero-02" />);
    await click("npx kolamui add hero-02 Copy");
    expect(writeText.mock.calls).toEqual([["npx kolamui add hero-02"]]);
    expect(screen.getByRole("button", { name: "npx kolamui add hero-02 Copied" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.getByRole("status").textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.getByRole("button", { name: "npx kolamui add hero-02 Copy" })).toBeDefined();
  });

  it("copies from a frame's icon, which turns to a check", async () => {
    render(<CopyInstallIcon name="hero-01" />);
    const button = screen.getByRole("button", { name: "Copy install command for hero-01" });
    const icon = button.innerHTML;
    await click("Copy install command for hero-01");
    expect(writeText.mock.calls).toEqual([["npx kolamui add hero-01"]]);
    expect(button.innerHTML).not.toBe(icon);
    expect(screen.getByRole("status").textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(2000));
    expect(button.innerHTML).toBe(icon);
  });

  it.each([
    ["MacIntel", "Press ⌘C to copy."],
    ["Win32", "Press Ctrl+C to copy."],
    ["Linux x86_64", "Press Ctrl+C to copy."],
  ])(
    "selects the command and names the keys when the clipboard is blocked (%s)",
    async (os, tip) => {
      vi.spyOn(navigator, "platform", "get").mockReturnValue(os);
      writeText.mockRejectedValue(new DOMException("Blocked", "NotAllowedError"));
      render(<CopyInstallButton name="hero-02" />);
      await click("npx kolamui add hero-02 Copy");
      expect(window.getSelection()?.toString()).toBe("npx kolamui add hero-02");
      expect(screen.getByRole("status").textContent).toBe(tip);
      expect(screen.getAllByText(tip).length).toBeGreaterThan(1);
    },
  );
});
