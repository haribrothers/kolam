import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { SignIn01, type SignIn01Props } from "../blocks/sign-in-01/sign-in-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-24 Split sign-in form (%s)", (name) => {
  const show = (props: SignIn01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <SignIn01 {...props} />
      </PrimitivesProvider>,
    );
  const email = () => screen.getByRole("textbox", { name: "Work email" });
  const password = () => screen.getByLabelText("Password");
  const signIn = () => screen.getByRole("button", { name: "Sign in" });

  it("has a dark brand panel with line art and a customer's quote", () => {
    const { container } = show();
    const panel = container.querySelector("[data-slot=sign-in-01-brand]");
    expect(panel).toHaveAttribute("data-mode", "dark");
    expect(panel).toHaveTextContent("“The only dashboard our whole company opens every morning.”");
    const art = panel?.querySelector("[data-slot=sign-in-01-kolam]");
    expect(art).toHaveAttribute("aria-hidden", "true");
    expect(art?.querySelector("path")).not.toBeNull();
  });

  it("shows the social buttons, the divider, both fields and every link", () => {
    show();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome back");
    expect(screen.getByRole("button", { name: "Google" })).toBeVisible();
    expect(screen.getByRole("button", { name: "GitHub" })).toBeVisible();
    expect(screen.getByText("or")).toBeVisible();
    expect(email()).toHaveAttribute("autocomplete", "username");
    expect(password()).toHaveAttribute("autocomplete", "current-password");
    expect(screen.getByRole("link", { name: "Forgot password?" })).toBeVisible();
    expect(signIn()).toHaveAttribute("type", "submit");
    expect(screen.getByRole("link", { name: "Create an account" }).parentElement).toHaveTextContent(
      "New to Lumen? Create an account",
    );
  });

  it("shows and hides the password", async () => {
    show();
    await userEvent.type(password(), "kolam-lotus-9");
    expect(password()).toHaveAttribute("type", "password");
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(password()).toHaveAttribute("type", "text");
    expect(password()).toHaveValue("kolam-lotus-9");
    expect(toggle).toHaveTextContent(/^Hide/);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    expect(password()).toHaveAttribute("type", "password");
  });

  it("asks for what is missing and puts the focus there", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await userEvent.click(signIn());
    expect(email()).toHaveAccessibleDescription("Enter your work email.");
    expect(email()).toHaveFocus();
    await userEvent.type(email(), "ana@northwindlabs.example");
    expect(email()).not.toBeInvalid();
    await userEvent.click(signIn());
    expect(password()).toHaveAccessibleDescription("Enter your password.");
    expect(password()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with both values, and waits until its promise settles", async () => {
    let finish = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    show({ onSubmit });
    await userEvent.type(email(), "ana@northwindlabs.example");
    await userEvent.type(password(), "kolam-lotus-9{Enter}");
    expect(onSubmit.mock.calls).toEqual([
      [{ email: "ana@northwindlabs.example", password: "kolam-lotus-9" }],
    ]);
    expect(signIn()).toHaveAttribute("aria-disabled", "true");
    expect(signIn().querySelector("[data-slot=spinner]")).not.toBeNull();
    // Neither a click nor Enter sends it twice.
    await userEvent.type(password(), "{Enter}");
    signIn().click();
    expect(onSubmit).toHaveBeenCalledOnce();
    finish();
    await vi.waitFor(() => expect(signIn()).not.toHaveAttribute("aria-disabled"));
    expect(signIn().querySelector("[data-slot=spinner]")).toBeNull();
  });

  it("shows an error in an alert above the fields", () => {
    const error = "That email and password don’t match. Try again or reset your password.";
    show({ error });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(error);
    expect(alert.compareDocumentPosition(email())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("calls onProvider, and shows only the providers it is given", async () => {
    const onProvider = vi.fn();
    const { rerender } = show({ onProvider });
    await userEvent.click(screen.getByRole("button", { name: "Google" }));
    await userEvent.click(screen.getByRole("button", { name: "GitHub" }));
    expect(onProvider.mock.calls).toEqual([["google"], ["github"]]);
    rerender(<SignIn01 providers={["github"]} />);
    expect(screen.queryByRole("button", { name: "Google" })).toBeNull();
    expect(screen.getByRole("button", { name: "GitHub" })).toBeVisible();
    rerender(<SignIn01 providers={[]} />);
    expect(screen.queryByText("or")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = show({ error: "That email and password don’t match." });
    await userEvent.click(signIn());
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-24 sign-in-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("sign-in-01", ["sign-in-01.tsx"], []));
});
