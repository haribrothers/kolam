import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { rulesMet, strengthLabel } from "../blocks/sign-up-01/password-strength";
import { SignUp01, type SignUp01Props } from "../blocks/sign-up-01/sign-up-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const strong = "Kolam-lotus-9";

describe("US-BLK-25 password strength", () => {
  it("rates a password by four rules", () => {
    expect(rulesMet("")).toEqual([]);
    expect(rulesMet("kolam")).toEqual([]);
    expect(rulesMet("kolamlotusdot")).toEqual(["length"]);
    expect(rulesMet("Kolam")).toEqual(["case"]);
    expect(rulesMet("kolam9!")).toEqual(["number", "symbol"]);
    expect(rulesMet(strong)).toEqual(["length", "case", "number", "symbol"]);
    expect([0, 1, 2, 3, 4].map(strengthLabel)).toEqual([
      "",
      "Weak password",
      "Fair password",
      "Good password",
      "Strong password",
    ]);
  });
});

describe.each(primitiveNames)("US-BLK-25 Sign-up form with password strength (%s)", (name) => {
  const show = (props: SignUp01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <SignUp01 {...props} />
      </PrimitivesProvider>,
    );
  const field = (label: string) => screen.getByLabelText(label);
  const terms = () => screen.getByRole("checkbox", { name: /^I agree to the Terms/ });
  const create = () => userEvent.click(screen.getByRole("button", { name: "Create account" }));
  const bars = () => [
    ...document.querySelectorAll("[data-slot=sign-up-01-strength] [data-slot=progress]"),
  ];
  const full = () =>
    bars().filter(
      (bar) =>
        bar.querySelector("[role=progressbar]")?.ariaValueNow === "100" ||
        bar.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow") === "100",
    ).length;
  const meter = () =>
    document.querySelector<HTMLElement>("[data-slot=sign-up-01-strength] > [role=status]");
  const fill = async (password = strong) => {
    await userEvent.type(field("Full name"), "Rohan Mehta");
    await userEvent.type(field("Work email"), "rohan@saffronhealth.example");
    await userEvent.type(field("Password"), password);
  };

  it("shows the heading, the trial line, three fields, the terms and the button", () => {
    show();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Create your account");
    expect(screen.getByText("14-day Pro trial. No card needed.")).toBeVisible();
    expect(field("Full name")).toHaveAttribute("autocomplete", "name");
    expect(field("Work email")).toHaveAttribute("type", "email");
    expect(field("Password")).toHaveAttribute("autocomplete", "new-password");
    expect(terms()).not.toBeChecked();
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create account" })).toBeVisible();
  });

  it("fills a bar per rule met and says how strong it is, in a polite live region", async () => {
    show();
    expect(bars()).toHaveLength(4);
    expect(full()).toBe(0);
    expect(meter()).toBeEmptyDOMElement();
    for (const [added, count, label] of [
      ["kolamlotusdot", 1, "Weak password"],
      ["K", 2, "Fair password"],
      ["9", 3, "Good password"],
      ["!", 4, "Strong password"],
    ] as const) {
      await userEvent.type(field("Password"), added);
      expect(full(), label).toBe(count);
      expect(meter()).toHaveTextContent(label);
      expect(meter()?.classList.contains("text-success-text"), label).toBe(count === 4);
    }
    // A status region is polite by itself; the bars, which say the same, stay silent.
    expect(bars()[0]?.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("asks for the terms when the box isn't ticked", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await fill();
    await create();
    expect(terms()).toHaveAccessibleDescription(
      "Agree to the Terms and Privacy Policy to continue.",
    );
    expect(terms()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks for each missing field and goes to the first", async () => {
    show();
    await create();
    expect(field("Full name")).toHaveAccessibleDescription("Enter your full name.");
    expect(field("Work email")).toHaveAccessibleDescription("Enter your work email.");
    expect(field("Password")).toHaveAccessibleDescription("Enter a password.");
    expect(field("Full name")).toHaveFocus();
    await userEvent.type(field("Work email"), "rohan");
    await create();
    expect(field("Work email")).toHaveAccessibleDescription(
      "Enter an email address like name@company.com.",
    );
  });

  it("calls onSubmit with the name, email and password", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await fill();
    await userEvent.click(terms());
    await create();
    expect(onSubmit.mock.calls).toEqual([
      [{ name: "Rohan Mehta", email: "rohan@saffronhealth.example", password: strong }],
    ]);
  });

  it("takes a fair password by default, and as many rules as minStrength asks for", async () => {
    const onSubmit = vi.fn();
    const { rerender } = show({ onSubmit });
    await fill("kolam9");
    await userEvent.click(terms());
    await create();
    expect(field("Password")).toHaveAccessibleDescription(
      "Make it stronger: add more characters, 12 in all, upper and lower case letters or a symbol.",
    );
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.type(field("Password"), "!");
    expect(meter()).toHaveTextContent("Fair password");
    await create();
    expect(onSubmit).toHaveBeenCalledOnce();
    rerender(
      <PrimitivesProvider value={name}>
        <SignUp01 onSubmit={onSubmit} minStrength={3} />
      </PrimitivesProvider>,
    );
    await create();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    await create();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-25 sign-up-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("sign-up-01", ["sign-up-01.tsx"], []));
});
