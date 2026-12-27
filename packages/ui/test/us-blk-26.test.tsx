import { primitiveNames } from "@internal/testing";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Otp01, type Otp01Props } from "../blocks/otp-01/otp-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

afterEach(() => vi.useRealTimers());

describe.each(primitiveNames)("US-BLK-26 One-time code form (%s)", (name) => {
  const show = (props: Otp01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Otp01 {...props} />
      </PrimitivesProvider>,
    );
  const cells = () =>
    [1, 2, 3, 4, 5, 6].map((place) =>
      screen.getByRole("textbox", { name: `Character ${place} of 6` }),
    ) as HTMLInputElement[];
  const typed = () =>
    cells()
      .map((cell) => cell.value)
      .join("");
  const verify = () => screen.getByRole("button", { name: "Verify" });
  const type = async (code: string) => {
    cells()[0]?.focus();
    await userEvent.keyboard(code);
  };
  const pass = (seconds: number) =>
    act(() => {
      vi.advanceTimersByTime(seconds * 1000);
    });

  it("shows where the code went, six cells in two groups of three and the resend timer", () => {
    const { container } = show();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Check your email");
    expect(screen.getByText(/^We sent a 6-digit code to/)).toHaveTextContent(
      "We sent a 6-digit code to rohan@saffronhealth.example",
    );
    expect(screen.getByRole("group", { name: "6-digit code" })).toBeVisible();
    expect(cells()).toHaveLength(6);
    expect(cells()[0]).toHaveAttribute("autocomplete", "one-time-code");
    expect(cells()[0]).toHaveAttribute("inputmode", "numeric");
    const parts = [...(container.querySelector("[data-slot=input-otp]")?.children ?? [])];
    expect(parts.findIndex((part) => part.getAttribute("aria-hidden") === "true")).toBe(3);
    expect(screen.getByText(/^Didn’t get it\?/)).toHaveTextContent("Didn’t get it? Resend in 0:42");
  });

  it("keeps Verify off until all six digits are there, then passes the code on", async () => {
    const onVerify = vi.fn();
    show({ onVerify });
    expect(verify()).toBeDisabled();
    await type("48120");
    expect(verify()).toBeDisabled();
    await userEvent.keyboard("7");
    expect(typed()).toBe("481207");
    expect(verify()).toBeEnabled();
    // Typing the last digit leaves the focus in its cell.
    expect(verify()).not.toHaveFocus();
    await userEvent.click(verify());
    expect(onVerify.mock.calls).toEqual([["481207"]]);
  });

  it("goes back a cell with Backspace in an empty one", async () => {
    show();
    await type("48");
    expect(cells()[2]).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(cells()[1]).toHaveFocus());
  });

  it("counts down, offers a new code at 0:00, and starts again at 1:00", () => {
    vi.useFakeTimers();
    const onResend = vi.fn();
    show({ onResend });
    pass(41);
    expect(screen.getByText(/^Didn’t get it\?/)).toHaveTextContent("Resend in 0:01");
    expect(screen.queryByRole("button", { name: "Resend code" })).toBeNull();
    pass(1);
    expect(screen.queryByText(/^Didn’t get it\?/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Resend code" }));
    expect(onResend).toHaveBeenCalledOnce();
    expect(screen.getByText(/^Didn’t get it\?/)).toHaveTextContent("Resend in 1:00");
    expect(screen.getByText("We sent a new code.")).toHaveAttribute("role", "status");
    expect(cells()[0]).toHaveFocus();
    pass(1);
    expect(screen.getByText(/^Didn’t get it\?/)).toHaveTextContent("Resend in 0:59");
    pass(59);
    expect(screen.getByRole("button", { name: "Resend code" })).toBeVisible();
  });

  it("shows an error below the cells and marks them invalid", () => {
    const error = "That code didn’t work. Check the email and try again.";
    show({ error });
    const message = screen.getByText(error);
    for (const cell of cells()) expect(cell).toBeInvalid();
    expect(cells()[0]).toHaveAccessibleDescription(error);
    expect(cells()[5]?.compareDocumentPosition(message)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("has no accessibility violations", async () => {
    const { container } = show({ error: "That code didn’t work." });
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-26 otp-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("otp-01", ["otp-01.tsx"], []));
});
