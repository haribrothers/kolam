import { eachPrimitive } from "@internal/testing/primitives";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { type CheckboxProps, implementations } from ".";

describe.each(eachPrimitive(implementations))("US-CMP-06 Checkbox (%s)", (_name, Checkbox) => {
  it("is a checkbox named by its label", () => {
    render(<Checkbox label="Email me updates" />);
    expect(screen.getByRole("checkbox", { name: "Email me updates" })).not.toBeChecked();
  });

  it("switches between checked and unchecked with Space", async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Email me updates" onCheckedChange={onCheckedChange} />);
    await userEvent.tab();
    const box = screen.getByRole("checkbox");
    expect(box).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(box).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard(" ");
    expect(box).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it("shows the indeterminate mark on a partly ticked parent, and clicking it ticks every child", async () => {
    render(<SelectAll Checkbox={Checkbox} />);
    const parent = screen.getByRole("checkbox", { name: "Select all" });
    expect(parent).toHaveAttribute("aria-checked", "mixed");
    expect(parent.querySelector("svg:last-of-type")?.getAttribute("class")).toMatch(
      /group-aria-\[checked=mixed\]\/checkbox:block/,
    );
    await userEvent.click(parent);
    for (const name of ["Invoices", "Receipts", "Reminders"]) {
      expect(screen.getByRole("checkbox", { name })).toBeChecked();
    }
    expect(parent).toHaveAttribute("aria-checked", "true");
  });

  it("toggles when any part of a card is clicked, and the card row is at least 44 px", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Checkbox
        variant="card"
        label="Weekly digest"
        description="One email on Mondays"
        onCheckedChange={onCheckedChange}
      />,
    );
    const card = screen.getByRole("checkbox").closest("label") as HTMLElement;
    expect(card.className).toMatch(/min-h-touch-min/);
    await userEvent.click(screen.getByText("One email on Mondays"));
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(card);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription("One email on Mondays");
  });

  it("shows the error and sets aria-invalid when the form validates an unchecked box", async () => {
    render(<LicenceForm Checkbox={Checkbox} />);
    const box = screen.getByRole("checkbox", { name: "I accept the licence" });
    expect(box).not.toHaveAttribute("aria-invalid");
    fireEvent.submit(screen.getByRole("form"));
    expect(await screen.findByText("Accept to continue")).toBeVisible();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAccessibleDescription("Accept to continue");
    expect(box.className).toMatch(/aria-invalid:border-danger/);
    await userEvent.click(box);
    expect(screen.queryByText("Accept to continue")).toBeNull();
  });

  it("can be disabled", () => {
    render(<Checkbox label="Required by admin" disabled defaultChecked />);
    const box = screen.getByRole("checkbox", { name: "Required by admin" });
    expect(box.closest("label")).toHaveAttribute("data-disabled");
  });

  it("keeps a disabled checkbox's description inside a label tied to the disabled control", () => {
    render(
      <Checkbox
        label="A new device signs in"
        description="Always on, to keep your account safe."
        disabled
      />,
    );
    const label = screen.getByText("Always on, to keep your account safe.").closest("label");
    // The label's for, or a native input inside it: either way checkers read its text as disabled.
    const control = label?.htmlFor
      ? document.getElementById(label.htmlFor)
      : label?.querySelector("input");
    expect(control).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Checkbox label="Email me updates" />
        <Checkbox label="Select all" checked="indeterminate" />
        <Checkbox label="Weekly digest" description="One email on Mondays" defaultChecked />
        <Checkbox label="I accept the licence" error="Accept to continue" />
        <Checkbox variant="card" label="Pro" description="One developer" />
        <Checkbox aria-label="Select row" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

function SelectAll({ Checkbox }: { Checkbox: ComponentType<CheckboxProps> }) {
  const [ticked, setTicked] = useState({ Invoices: true, Receipts: false, Reminders: false });
  const values = Object.values(ticked);
  const all = values.every(Boolean);
  const some = values.some(Boolean);
  return (
    <>
      <Checkbox
        label="Select all"
        checked={all ? true : some ? "indeterminate" : false}
        onCheckedChange={(next) => setTicked({ Invoices: next, Receipts: next, Reminders: next })}
      />
      {Object.entries(ticked).map(([name, value]) => (
        <Checkbox
          key={name}
          label={name}
          checked={value}
          onCheckedChange={(next) => setTicked((t) => ({ ...t, [name]: next }))}
        />
      ))}
    </>
  );
}

function LicenceForm({ Checkbox }: { Checkbox: ComponentType<CheckboxProps> }) {
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | undefined>();
  return (
    <form
      aria-label="Licence"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setError(accepted ? undefined : "Accept to continue");
      }}
    >
      <Checkbox
        label="I accept the licence"
        checked={accepted}
        error={error}
        onCheckedChange={(next) => {
          setAccepted(next);
          if (next) setError(undefined);
        }}
      />
    </form>
  );
}
