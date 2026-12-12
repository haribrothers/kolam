import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import {
  implementations,
  Select,
  SelectGroup,
  SelectItem,
  type SelectProps,
  SelectSeparator,
} from ".";

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

function Plans(props: Partial<SelectProps>) {
  return (
    <Select placeholder="Choose a plan" aria-label="Plan" {...props}>
      <SelectGroup label="Plans">
        <SelectItem value="free">Free</SelectItem>
        <SelectItem value="pro">Pro</SelectItem>
        <SelectItem value="team">Team</SelectItem>
      </SelectGroup>
      <SelectSeparator />
      <SelectItem value="enterprise" disabled>
        Enterprise
      </SelectItem>
    </Select>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-08 Select (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("shows the placeholder until something is chosen", () => {
    renderIn(<Plans />);
    expect(screen.getByRole("combobox", { name: "Plan" })).toHaveTextContent("Choose a plan");
  });

  it("shows the chosen item's label in the trigger", () => {
    renderIn(<Plans defaultValue="team" />);
    expect(screen.getByRole("combobox", { name: "Plan" })).toHaveTextContent("Team");
  });

  for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
    it(`opens with ${key.trim() || "Space"} and focuses the selected item`, async () => {
      const user = userEvent.setup();
      renderIn(<Plans defaultValue="pro" />);
      const trigger = screen.getByRole("combobox", { name: "Plan" });
      trigger.focus();
      await user.keyboard(key);
      const listbox = await screen.findByRole("listbox");
      expect(listbox).toBeVisible();
      await waitFor(() => expect(screen.getByRole("option", { name: "Pro" })).toHaveFocus());
    });
  }

  it("jumps to the item that matches typed letters", async () => {
    const user = userEvent.setup();
    renderIn(<Plans defaultValue="free" />);
    screen.getByRole("combobox", { name: "Plan" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Free" })).toHaveFocus());
    await user.keyboard("te");
    await waitFor(() => expect(screen.getByRole("option", { name: "Team" })).toHaveFocus());
  });

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderIn(<Plans />);
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("shows the group label, a check on the selected item and a disabled item", async () => {
    const user = userEvent.setup();
    renderIn(<Plans defaultValue="team" />);
    await user.click(screen.getByRole("combobox", { name: "Plan" }));
    const listbox = await screen.findByRole("listbox");
    expect(listbox).toHaveTextContent("Plans");
    expect(screen.getByRole("group", { name: "Plans" })).toBeInTheDocument();
    const team = screen.getByRole("option", { name: "Team" });
    expect(team).toHaveAttribute("aria-selected", "true");
    expect(team.querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("option", { name: "Free" }).querySelector("svg")).toBeNull();
    expect(screen.getByRole("option", { name: "Enterprise" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("calls onValueChange and updates the trigger when an item is picked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Plans onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox", { name: "Plan" }));
    await user.click(await screen.findByRole("option", { name: "Pro" }));
    expect(onValueChange).toHaveBeenCalledWith("pro");
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Plan" })).toHaveTextContent("Pro"),
    );
  });

  it('shows "Pick a plan" when a required select is submitted empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    renderIn(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Plans name="plan" required errorMessage="Pick a plan" />
        <button type="submit">Continue</button>
      </form>,
    );
    expect(screen.queryByText("Pick a plan")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onSubmit).not.toHaveBeenCalled();
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    expect(await screen.findByText("Pick a plan")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Pick a plan");
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(await screen.findByRole("option", { name: "Team" }));
    await waitFor(() => expect(screen.queryByText("Pick a plan")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    const form = screen.getByRole("button", { name: "Continue" }).closest("form");
    const data = new FormData(form as HTMLFormElement);
    expect(data.get("plan")).toBe("team");
  });

  it("shows the invalid state and the error message when invalid", () => {
    renderIn(<Plans invalid errorMessage="Pick a plan" />);
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger.className).toMatch(/aria-invalid:border-danger/);
    expect(trigger).toHaveAccessibleDescription("Pick a plan");
  });

  it("uses each size's control height", () => {
    const { rerender } = renderIn(<Plans size="sm" />);
    expect(screen.getByRole("combobox").className).toMatch(/\bh-control-sm\b/);
    rerender(
      <PrimitivesProvider value={primitive}>
        <Plans size="lg" />
      </PrimitivesProvider>,
    );
    expect(screen.getByRole("combobox").className).toMatch(/\bh-control-lg\b/);
  });

  it("can be disabled", () => {
    renderIn(<Plans disabled defaultValue="team" />);
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    expect(trigger.hasAttribute("disabled") || trigger.hasAttribute("data-disabled")).toBe(true);
  });

  it("renders a custom trigger element", () => {
    const Implementation = implementations[primitive];
    const items = [
      <SelectItem key="free" value="free">
        Free
      </SelectItem>,
      <SelectItem key="pro" value="pro">
        Pro
      </SelectItem>,
    ];
    renderIn(
      primitive === "radix" ? (
        <Implementation asChild aria-label="Plan" placeholder="Choose a plan">
          <Button variant="outline" />
          {items}
        </Implementation>
      ) : (
        <Implementation
          render={<Button variant="outline" />}
          aria-label="Plan"
          placeholder="Choose a plan"
        >
          {items}
        </Implementation>
      ),
    );
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    expect(trigger.className).toMatch(/var\(--border-color-control,var\(--input\)\)/);
    expect(trigger.className).not.toMatch(/h-control\b.*rounded-control/);
    expect(trigger).toHaveTextContent("Choose a plan");
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(
      <>
        <Plans defaultValue="team" />
        <Plans invalid errorMessage="Pick a plan" aria-label="Second plan" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("combobox", { name: "Plan" }));
    await screen.findByRole("listbox");
    await act(async () => {});
    // The open popup is portalled to the body; landmarks belong to the page, not the component.
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});

describe.each(eachPrimitive(fieldImplementations))(
  "Select in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("rests the label with no value, hiding the placeholder, and rises it once one is chosen (D-204)", async () => {
      const { container } = render(
        wrap(
          <Field label="Plan" labelPlacement="floating">
            <Select placeholder="Choose a plan">
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="pro">Pro</SelectItem>
            </Select>
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      const trigger = screen.getByRole("combobox", { name: "Plan" });
      expect(box).toContainElement(trigger);
      expect(trigger).toHaveAttribute("data-placeholder");
      expect(box.className).toContain(
        "[&_[data-slot=select-trigger][data-placeholder]:not(:focus)]:text-transparent",
      );
      expect(label.className).toContain(
        "group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:top-1.5",
      );
      await userEvent.click(trigger);
      await userEvent.click(await screen.findByRole("option", { name: "Pro" }));
      await waitFor(() => expect(trigger).not.toHaveAttribute("data-placeholder"));
    });
  },
);
