import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Kbd } from ".";

function onPlatform(platform: string) {
  vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
}

afterEach(() => vi.restoreAllMocks());

const shownKeys = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-slot=kbd-key]")].map(
    (key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent,
  );

describe("US-CMP-21 Kbd", () => {
  it('shows "⌘ K" for mod+K on macOS', () => {
    onPlatform("MacIntel");
    const { container } = render(<Kbd keys={["mod", "K"]} />);
    expect(shownKeys(container)).toEqual(["⌘", "K"]);
    expect(container.querySelector("[data-slot=kbd]")).toHaveTextContent("⌘CommandK");
  });

  it('shows "Ctrl K" for mod+K elsewhere', () => {
    onPlatform("Win32");
    const { container } = render(<Kbd keys={["mod", "K"]} />);
    expect(shownKeys(container)).toEqual(["Ctrl", "K"]);
  });

  it("puts each key in its own box inside one kbd", () => {
    onPlatform("Linux x86_64");
    const { container } = render(<Kbd keys={["mod", "shift", "p"]} />);
    const root = container.querySelector("kbd[data-slot=kbd]") as HTMLElement;
    expect(root.querySelectorAll(":scope > kbd")).toHaveLength(3);
    expect(shownKeys(container)).toEqual(["Ctrl", "Shift", "P"]);
    expect(root.querySelector("kbd")?.className).toMatch(/\bh-5\b/);
  });

  it("says the Mac symbols in words to screen readers", () => {
    onPlatform("MacIntel");
    render(<Kbd keys={["mod", "shift", "P"]} />);
    expect(screen.getByText("Command")).toHaveClass("sr-only");
    expect(screen.getByText("Shift")).toHaveClass("sr-only");
  });

  it("is not focusable", () => {
    const { container } = render(<Kbd keys={["Esc"]} />);
    expect(container.querySelector("[tabindex]")).toBeNull();
  });

  it("has no axe violations", async () => {
    onPlatform("MacIntel");
    const { container } = render(
      <p>
        Press <Kbd keys={["mod", "K"]} /> to search, or <Kbd keys={["Esc"]} /> to close.
      </p>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
