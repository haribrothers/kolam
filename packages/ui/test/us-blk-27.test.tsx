import { primitiveNames } from "@internal/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Reset01, type Reset01Props } from "../blocks/reset-01/reset-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

afterEach(() => vi.useRealTimers());

const sent = "If an account exists for that email, a link is on its way. It works for 30 minutes.";

describe.each(primitiveNames)("US-BLK-27 Reset-password form (%s)", (name) => {
  const show = (props: Reset01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Reset01 {...props} />
      </PrimitivesProvider>,
    );
  const email = () => screen.getByRole("textbox", { name: "Work email" });
  const button = () => screen.getByRole("button");
  const send = async (address: string) => {
    await userEvent.clear(email());
    await userEvent.type(email(), `${address}{Enter}`);
  };

  it("shows the way back, the heading, the line, the field and the button", () => {
    show();
    const back = screen.getByRole("link", { name: "Back to sign in" });
    expect(back.querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Reset your password");
    expect(screen.getByText("Enter your work email and we’ll send a reset link.")).toBeVisible();
    expect(email()).toBeVisible();
    expect(button()).toHaveTextContent("Send reset link");
    expect(screen.queryByText(sent)).toBeNull();
  });

  it("calls onSubmit and says a link is on its way, in a success alert", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await send("leo@mangomobility.example");
    expect(onSubmit.mock.calls).toEqual([["leo@mangomobility.example"]]);
    const alert = (await screen.findByText(sent)).closest("[data-slot=alert]");
    expect(alert).toHaveAttribute("data-variant", "success");
    expect(alert?.parentElement).toHaveAttribute("role", "status");
  });

  it("says the same for every email, whatever onSubmit does", async () => {
    for (const address of ["leo@mangomobility.example", "nobody@nowhere.example"]) {
      const { unmount } = show({ onSubmit: () => Promise.resolve() });
      await send(address);
      expect(await screen.findByText(sent)).toBeVisible();
      expect(button()).toHaveTextContent("Resend link");
      unmount();
    }
  });

  it("offers Resend link, off for 30 s and on again after", async () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();
    show({ onSubmit });
    fireEvent.change(email(), { target: { value: "leo@mangomobility.example" } });
    const submit = () =>
      act(async () => {
        fireEvent.click(button());
        await Promise.resolve();
      });
    await submit();
    expect(button()).toHaveTextContent("Resend link");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    await submit();
    act(() => {
      vi.advanceTimersByTime(29_900);
    });
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(onSubmit).toHaveBeenCalledOnce();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(button()).not.toHaveAttribute("aria-disabled");
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(button()).toHaveAttribute("aria-disabled", "true");
  });

  it("asks for a real address", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await userEvent.click(button());
    expect(email()).toHaveAccessibleDescription("Enter your work email.");
    expect(email()).toHaveFocus();
    await send("leo");
    expect(email()).toHaveAccessibleDescription("Enter an email address like name@company.com.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("says how long the link works", async () => {
    show({ linkMinutes: 60 });
    await send("leo@mangomobility.example");
    expect(await screen.findByText(/It works for 60 minutes\.$/)).toBeVisible();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    await send("leo@mangomobility.example");
    await screen.findByText(sent);
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-27 reset-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("reset-01", ["reset-01.tsx"], []));
});
