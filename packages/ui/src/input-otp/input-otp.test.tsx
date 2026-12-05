import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

const slots = () => screen.getAllByRole("textbox");

describe.each(eachPrimitive(implementations))("US-CMP-05 InputOtp (%s)", (_name, InputOtp) => {
  it("is a named group of 6 boxes by default, with 4 and 8 as options", () => {
    const { rerender } = render(<InputOtp aria-label="Verification code" />);
    expect(screen.getByRole("group", { name: "Verification code" })).toBeInTheDocument();
    expect(slots()).toHaveLength(6);
    expect(slots()[1]).toHaveAccessibleName("Character 2 of 6");
    rerender(<InputOtp aria-label="PIN" length={4} />);
    expect(slots()).toHaveLength(4);
    rerender(<InputOtp aria-label="Code" length={8} />);
    expect(slots()).toHaveLength(8);
  });

  it('offers the code a phone received on the first box (autocomplete="one-time-code")', () => {
    render(<InputOtp aria-label="Verification code" />);
    const [first, ...rest] = slots();
    expect(first).toHaveAttribute("autocomplete", "one-time-code");
    for (const slot of rest) expect(slot).not.toHaveAttribute("autocomplete", "one-time-code");
  });

  it('fills every box and fires onComplete("481902") once when "481902" is pasted', async () => {
    const onComplete = vi.fn();
    const onValueChange = vi.fn();
    render(
      <InputOtp
        aria-label="Verification code"
        onComplete={onComplete}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(slots()[0] as HTMLElement);
    await userEvent.paste("481902");
    expect(slots().map((slot) => (slot as HTMLInputElement).value)).toEqual([
      "4",
      "8",
      "1",
      "9",
      "0",
      "2",
    ]);
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("481902");
    expect(onValueChange).toHaveBeenLastCalledWith("481902");
  });

  it("moves forward while typing, back on Backspace, and completes on the last box", async () => {
    const onComplete = vi.fn();
    render(<InputOtp aria-label="Verification code" length={4} onComplete={onComplete} />);
    await userEvent.click(slots()[0] as HTMLElement);
    await userEvent.keyboard("12");
    expect(slots()[2]).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(slots()[1]).toHaveFocus());
    expect(onComplete).not.toHaveBeenCalled();
    await userEvent.keyboard("234");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("1234");
  });

  it("accepts only digits by default, and letters too with pattern alphanumeric", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <InputOtp aria-label="Code" length={4} onValueChange={onValueChange} />,
    );
    await userEvent.click(slots()[0] as HTMLElement);
    await userEvent.keyboard("a");
    expect(slots()[0]).toHaveValue("");
    rerender(
      <InputOtp
        aria-label="Code"
        length={4}
        pattern="alphanumeric"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(slots()[0] as HTMLElement);
    await userEvent.keyboard("a");
    expect(onValueChange).toHaveBeenLastCalledWith("a");
  });

  it("shows the error with danger borders when the consumer sets it", () => {
    render(
      <InputOtp
        aria-label="Verification code"
        defaultValue="481902"
        error="That code has expired. Send a new one."
      />,
    );
    expect(screen.getByText("That code has expired. Send a new one.")).toBeVisible();
    for (const slot of slots()) {
      expect(slot).toHaveAttribute("aria-invalid", "true");
      expect(slot.className).toMatch(/aria-invalid:border-danger/);
      expect(slot).toHaveAccessibleDescription("That code has expired. Send a new one.");
    }
  });

  it("can be disabled", () => {
    render(<InputOtp aria-label="Verification code" defaultValue="481902" disabled />);
    for (const slot of slots()) expect(slot).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <InputOtp aria-label="Verification code" />
        <InputOtp aria-label="PIN" length={4} defaultValue="12" />
        <InputOtp aria-label="Expired code" defaultValue="481902" error="That code has expired." />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
