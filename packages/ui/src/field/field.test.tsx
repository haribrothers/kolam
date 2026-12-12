import { eachPrimitive } from "@internal/testing/primitives";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Checkbox } from "../checkbox";
import { Input } from "../input";
import { PrimitivesProvider } from "../primitives";
import { Select, SelectItem } from "../select";
import { Slider } from "../slider";
import { Switch } from "../switch";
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

  it("puts the label beside the control with labelPlacement side, and lets it win over orientation", () => {
    const { container } = render(
      wrap(
        <>
          <Field label="Name" labelPlacement="side">
            <Input />
          </Field>
          <Field label="City" labelPlacement="above" orientation="horizontal">
            <Input />
          </Field>
          <Field label="Team" orientation="vertical">
            <Input />
          </Field>
        </>,
      ),
    );
    const [side, above, vertical] = container.querySelectorAll<HTMLElement>("[data-slot=field]");
    expect(side).toHaveAttribute("data-label-placement", "side");
    expect(side).toHaveAttribute("data-orientation", "horizontal");
    expect(side?.className).toMatch(/sm:grid-cols-/);
    expect(above).toHaveAttribute("data-label-placement", "above");
    expect(above?.className).not.toMatch(/sm:grid-cols-/);
    expect(vertical).toHaveAttribute("data-label-placement", "above");
  });

  it("floats a real label inside the control, which grows by 1rem", async () => {
    const { container } = render(
      wrap(
        <Field label="Email" labelPlacement="floating">
          <Input type="email" placeholder="you@example.com" />
        </Field>,
      ),
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    const label = screen.getByText("Email").closest("label") as HTMLLabelElement;
    expect(label).toHaveAttribute("for", input.id);
    const root = container.querySelector("[data-slot=field]") as HTMLElement;
    expect(root).toHaveAttribute("data-label-placement", "floating");
    expect(root.className).toContain("[--field-float-h:calc(var(--control-h)+1rem)]");
    // The label shares a box with the control, after it, so it sits inside the border.
    const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
    expect(box).toContainElement(input);
    expect(box).toContainElement(label);
    expect(box.className).toContain("[--control-h:var(--field-float-h)]");
    // sm and lg controls grow too: their heights read --control-sm and --control-lg.
    expect(box.className).toContain("[--control-sm:var(--field-float-h-sm)]");
    expect(box.className).toContain("[--control-lg:var(--field-float-h-lg)]");
    // It rises to the top at 80 % on focus or value, in accent-text while focused.
    expect(label.className).toMatch(/group-focus-within\/float:scale-80/);
    expect(label.className).toMatch(/group-focus-within\/float:text-accent-text/);
    // A visible input with a value raises it; a Select's hidden form input never does.
    expect(label.className).toContain(
      "group-has-[input:not([type=hidden]):not([aria-hidden=true]):not(:placeholder-shown)]/float:top-1.5",
    );
    // A Select trigger raises it once it no longer shows its placeholder.
    expect(label.className).toContain(
      "group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:top-1.5",
    );
    expect(label.className).toMatch(/duration-\(--duration-fast\) ease-enter/);
    expect(label.className).toMatch(/motion-reduce:transition-none/);
    // The placeholder shows only while the control has focus.
    expect(box.className).toContain("[&_input::placeholder]:text-transparent");
    expect(box.className).toContain("[&_input:focus::placeholder]:text-placeholder");
    expect(input).toHaveAttribute("placeholder", "you@example.com");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("gives a floating label's input a blank placeholder, so an empty one keeps the label down", () => {
    render(
      wrap(
        <Field label="Email" labelPlacement="floating">
          <Input />
        </Field>,
      ),
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("placeholder", " ");
  });

  it("marks a floating field filled from its value, so a select's label stays up", async () => {
    const { container } = render(
      wrap(
        <Field label="Plan" labelPlacement="floating">
          <Input defaultValue="Team" />
        </Field>,
      ),
    );
    const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
    expect(box).toHaveAttribute("data-filled");
    await userEvent.clear(screen.getByRole("textbox", { name: "Plan" }));
    expect(box).not.toHaveAttribute("data-filled");
  });

  it("turns a floating label danger-coloured with an error and keeps the help below", () => {
    render(
      wrap(
        <Field
          label="Work email"
          labelPlacement="floating"
          description="We send the invoice here."
          error="Enter a full email address"
        >
          <Input defaultValue="maya@" maxLength={40} />
        </Field>,
      ),
    );
    const input = screen.getByRole("textbox", { name: "Work email" });
    fireEvent.blur(input);
    const label = screen.getByText("Work email").closest("label") as HTMLLabelElement;
    expect(label.className).toMatch(/(^|\s)text-danger-text(\s|$)/);
    expect(label.className).toMatch(/group-focus-within\/float:text-danger-text/);
    expect(label.className).not.toMatch(/group-focus-within\/float:text-accent-text/);
    expect(screen.getByText("Enter a full email address")).toBeVisible();
    expect(screen.getByText("We send the invoice here.")).toBeVisible();
    expect(screen.getByText("5/40")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(
      /We send the invoice here\..*Enter a full email address/,
    );
  });

  it("floats a label inside a textarea, with no warning (D-204)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      wrap(
        <Field label="Bio" labelPlacement="floating">
          <Textarea />
        </Field>,
      ),
    );
    const root = container.querySelector("[data-slot=field]") as HTMLElement;
    expect(root).toHaveAttribute("data-label-placement", "floating");
    const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
    expect(box.querySelector("label")).toHaveAttribute(
      "for",
      screen.getByRole("textbox", { name: "Bio" }).id,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["checkbox", <Checkbox key="c" />],
    ["switch", <Switch key="s" />],
    ["slider", <Slider key="r" defaultValue={[40]} />],
  ])("puts a floating label above a %s, with a warning in development", (_kind, control) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      wrap(
        <Field label="Updates" labelPlacement="floating">
          {control}
        </Field>,
      ),
    );
    const root = container.querySelector("[data-slot=field]") as HTMLElement;
    expect(root).toHaveAttribute("data-label-placement", "above");
    const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
    expect(box.querySelector("label")).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^Field: a floating label needs/));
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
