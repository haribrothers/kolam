import { eachPrimitive } from "@internal/testing/primitives";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Input } from "../input";
import { PrimitivesProvider } from "../primitives";
import { Select, SelectItem } from "../select";
import { Textarea } from "../textarea";
import { implementations } from ".";

afterEach(() => vi.restoreAllMocks());

describe.each(eachPrimitive(implementations))("Field (%s)", (name, Field) => {
  const wrap = (ui: ReactNode) => <PrimitivesProvider value={name}>{ui}</PrimitivesProvider>;

  /** A work email field that validates on every change, as an app would. */
  function WorkEmail({ children }: { children?: ReactNode }) {
    const [email, setEmail] = useState("");
    const error =
      email.includes("@") && /@.+\..+/.test(email) ? undefined : "Enter a full email address";
    return wrap(
      <>
        <Field label="Work email" required error={error}>
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        {children}
      </>,
    );
  }

  it("gives the input an id, points the label's for at it and describes it with the description", () => {
    render(
      wrap(
        <Field label="Display name" description="Shown on your profile and invoices.">
          <Input />
        </Field>,
      ),
    );
    const input = screen.getByRole("textbox", { name: "Display name" });
    expect(input.id).not.toBe("");
    expect(screen.getByText("Display name").closest("label")).toHaveAttribute("for", input.id);
    const description = screen.getByText("Shown on your profile and invoices.");
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(description.id);
    expect(input).toHaveAccessibleDescription("Shown on your profile and invoices.");
  });

  it("shows no error while the person is still typing", async () => {
    render(<WorkEmail />);
    const input = screen.getByRole("textbox", { name: "Work email" });
    await userEvent.type(input, "maya@");
    expect(screen.queryByText("Enter a full email address")).toBeNull();
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("shows the error with the danger border once the person leaves the field", async () => {
    render(
      <WorkEmail>
        <button type="button">Next</button>
      </WorkEmail>,
    );
    const input = screen.getByRole("textbox", { name: "Work email" });
    await userEvent.type(input, "maya@");
    await userEvent.tab();
    const error = screen.getByText("Enter a full email address");
    expect(error).toBeVisible();
    expect(error.className).toMatch(/text-danger-text/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.className).toMatch(/aria-invalid:border-danger/);
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(error.id);
    expect(input).toHaveAccessibleDescription("Enter a full email address");
  });

  it("clears the error as soon as the value is fixed", async () => {
    render(<WorkEmail />);
    const input = screen.getByRole("textbox", { name: "Work email" });
    await userEvent.type(input, "maya@");
    fireEvent.blur(input);
    expect(screen.getByText("Enter a full email address")).toBeInTheDocument();
    await userEvent.type(input, "acme.dev");
    expect(screen.queryByText("Enter a full email address")).toBeNull();
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("shows the error when the form is submitted", () => {
    render(
      wrap(
        <form onSubmit={(event) => event.preventDefault()}>
          <Field label="Work email" error="Enter a full email address">
            <Input />
          </Field>
        </form>,
      ),
    );
    expect(screen.queryByText("Enter a full email address")).toBeNull();
    fireEvent.submit(screen.getByRole("textbox").closest("form") as HTMLFormElement);
    expect(screen.getByText("Enter a full email address")).toBeInTheDocument();
  });

  it("marks the label required and the control aria-required", () => {
    render(<WorkEmail />);
    expect(screen.getByText("Work email").closest("label")).toHaveTextContent("Work email *");
    expect(screen.getByRole("textbox", { name: "Work email" })).toHaveAttribute(
      "aria-required",
      "true",
    );
  });

  it("dims the label of a disabled control", () => {
    render(
      wrap(
        <Field label="Team ID" description="Set by your admin.">
          <Input defaultValue="acme-7c1" disabled />
        </Field>,
      ),
    );
    expect(screen.getByRole("textbox", { name: "Team ID" })).toBeDisabled();
    expect(screen.getByText("Team ID").closest("label")).toHaveAttribute("data-disabled");
  });

  it("puts the label on the left from 640 px when horizontal", () => {
    const { container } = render(
      wrap(
        <Field label="Name" orientation="horizontal">
          <Input />
        </Field>,
      ),
    );
    const root = container.querySelector("[data-slot=field]") as HTMLElement;
    expect(root).toHaveAttribute("data-orientation", "horizontal");
    expect(root.className).toMatch(/sm:grid-cols-/);
  });

  it("counts characters when the control has a maxLength", async () => {
    render(
      wrap(
        <Field label="Username">
          <Input maxLength={20} defaultValue="maya" />
        </Field>,
      ),
    );
    expect(screen.getByText("4/20")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox"), "-iyer");
    expect(screen.getByText("9/20")).toBeInTheDocument();
  });

  it("keeps the Input's placeholder warning quiet, since the label names it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      wrap(
        <Field label="Email">
          <Input placeholder="you@company.com" />
        </Field>,
      ),
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("names a textarea and marks it invalid and required, like an input", async () => {
    const { container } = render(
      wrap(
        <Field
          label="Bio"
          description="Shown on your profile."
          required
          error="Write at least 20 characters"
        >
          <Textarea />
        </Field>,
      ),
    );
    const bio = screen.getByRole("textbox", { name: /^Bio/ });
    fireEvent.blur(bio);
    expect(bio).toHaveAttribute("aria-invalid", "true");
    expect(bio).toHaveAttribute("aria-required", "true");
    expect(bio).toHaveAccessibleDescription(
      /Shown on your profile\..*Write at least 20 characters/,
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it("names a select's trigger and marks it invalid and required", async () => {
    const { container } = render(
      wrap(
        <Field label="Role" required error="Choose a role">
          <Select placeholder="Choose a role">
            <SelectItem value="editor">Editor</SelectItem>
            <SelectItem value="viewer">Viewer</SelectItem>
          </Select>
        </Field>,
      ),
    );
    const role = screen.getByRole("combobox", { name: /^Role/ });
    fireEvent.blur(role);
    expect(role).toHaveAttribute("aria-invalid", "true");
    expect(role).toHaveAttribute("aria-required", "true");
    expect(role).toHaveAccessibleDescription("Choose a role");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      wrap(
        <>
          <Field label="Display name" description="Shown on your profile and invoices.">
            <Input defaultValue="Maya Iyer" />
          </Field>
          <Field label="Work email" required error="Enter a full email address">
            <Input defaultValue="maya@" />
          </Field>
        </>,
      ),
    );
    fireEvent.blur(screen.getByRole("textbox", { name: "Work email" }));
    expect((await axe(container)).violations).toEqual([]);
  });
});
