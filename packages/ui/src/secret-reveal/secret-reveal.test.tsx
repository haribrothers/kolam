import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen } from "../../test/effects";
import { SecretReveal } from ".";

const key = "sk_live_51Kx7";
const text = () => screen.getByTestId("secret-value");
const frames = () => act(() => new Promise((done) => setTimeout(done, 40)));

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

describe("US-MOT-64 SecretReveal", () => {
  it("starts masked, with the value nowhere in the page", async () => {
    const { container } = render(<SecretReveal value={key} label="API key" />);
    expect(container).not.toHaveTextContent(key);
    expect(text()).toHaveTextContent("•".repeat(key.length));
    expect(screen.getByRole("button", { name: "Show" })).toHaveAttribute("aria-pressed", "false");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("reveals one character at a time from start to end within 600 ms on Show", async () => {
    render(<SecretReveal value={key} />);
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    await frames();
    const root = text().closest("[data-slot=secret-reveal]") as HTMLElement;
    expect(root).toHaveAttribute("data-shown", "");
    // Each character waits its share: the last starts before 600 ms are up.
    const each = Number.parseFloat(root.style.getPropertyValue("--k-each"));
    expect(each * (key.length - 1)).toBeLessThan(600);
    const cells = [...text().children] as HTMLElement[];
    expect(cells.map((cell) => Number(cell.style.getPropertyValue("--k-at")))).toEqual(
      [...key].map((_, at) => at),
    );
    // What can be read and selected is the key; the masks are hidden.
    const readable = cells.map(
      (cell) => cell.querySelector(":scope > :not([aria-hidden])")?.textContent,
    );
    expect(readable.join("")).toBe(key);
    expect(screen.getByRole("button", { name: "Hide" })).toHaveAttribute("aria-pressed", "true");
  });

  it("masks it again on Hide, and when the page is hidden", async () => {
    vi.useFakeTimers();
    render(<SecretReveal value={key} defaultShown />);
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    act(() => vi.advanceTimersByTime(400));
    expect(text()).not.toHaveTextContent(key);
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    act(() => vi.advanceTimersByTime(100));
    act(() => observeScreen.hideTab());
    act(() => vi.advanceTimersByTime(400));
    expect(text()).not.toHaveTextContent(key);
    expect(screen.getByRole("button", { name: "Show" })).toBeInTheDocument();
  });

  it("copies the full value and says Copied", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<SecretReveal value={key} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Copy/ }));
    });
    expect(writeText).toHaveBeenCalledWith(key);
    expect(screen.getByRole("button", { name: /Copied/ })).toBeInTheDocument();
  });

  it("shows the whole key at once with reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <SecretReveal value={key} />
      </MotionConfig>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    const root = text().closest("[data-slot=secret-reveal]") as HTMLElement;
    expect(root).toHaveAttribute("data-shown", "");
    expect(root).toHaveAttribute("data-still", "");
    expect(root.style.getPropertyValue("--k-each")).toBe("0ms");
  });
});
