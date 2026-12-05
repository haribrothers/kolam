import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
  implementations,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => vi.restoreAllMocks());

function DeleteDashboard(props: Partial<AlertDialogProps>) {
  return (
    <AlertDialog destructive onConfirm={() => {}} {...props}>
      <AlertDialogTrigger variant="destructive">Delete dashboard</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Acme dashboard?</AlertDialogTitle>
          <AlertDialogDescription>
            12 pages and their comments will be removed. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteTeam(props: Partial<AlertDialogProps>) {
  return (
    <AlertDialog destructive confirmText="acme" onConfirm={() => {}} {...props}>
      <AlertDialogTrigger variant="destructive">Delete team</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete the Acme team?</AlertDialogTitle>
          <AlertDialogDescription>
            Type <strong>acme</strong> to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction>Delete team</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-12 AlertDialog (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it('opens "Delete Acme dashboard?" as an alert dialog with focus on Cancel', async () => {
    const user = userEvent.setup();
    renderIn(<DeleteDashboard />);
    await user.click(screen.getByRole("button", { name: "Delete dashboard" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete Acme dashboard?" });
    expect(dialog).toHaveAccessibleDescription(
      "12 pages and their comments will be removed. This can't be undone.",
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
  });

  it("doesn't close when the scrim is clicked", async () => {
    const user = userEvent.setup();
    renderIn(<DeleteDashboard />);
    await user.click(screen.getByRole("button", { name: "Delete dashboard" }));
    await screen.findByRole("alertdialog");
    const scrim = document.querySelector("[data-slot=alert-dialog-backdrop]") as HTMLElement;
    expect(scrim).not.toBeNull();
    fireEvent.pointerDown(scrim);
    fireEvent.mouseDown(scrim);
    fireEvent.pointerUp(scrim);
    fireEvent.mouseUp(scrim);
    fireEvent.click(scrim);
    await act(async () => {});
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("cancels with Esc and with Cancel, returning focus to the trigger", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderIn(<DeleteDashboard onConfirm={onConfirm} />);
    const trigger = screen.getByRole("button", { name: "Delete dashboard" });
    await user.click(trigger);
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("runs onConfirm and closes when the destructive action is pressed", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderIn(<DeleteDashboard onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Delete dashboard" }));
    const action = await screen.findByRole("button", { name: "Delete" });
    expect(action.className).toMatch(/bg-danger/);
    await user.click(action);
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("waits for a returned promise, and stays open when it rejects", async () => {
    const user = userEvent.setup();
    let reject: (reason: Error) => void = () => {};
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail;
        }),
    );
    renderIn(<DeleteDashboard onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Delete dashboard" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("aria-busy", "true"),
    );
    await act(async () => reject(new Error("offline")));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Delete" })).not.toHaveAttribute("aria-busy"),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it('keeps "Delete team" disabled until the text equals "acme"', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderIn(<DeleteTeam onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Delete team" }));
    await screen.findByRole("alertdialog", { name: "Delete the Acme team?" });
    const field = screen.getByRole("textbox", { name: "Type acme to confirm" });
    await waitFor(() => expect(field).toHaveFocus());
    const action = () => screen.getByRole("button", { name: "Delete team" });
    expect(action()).toBeDisabled();
    await user.type(field, "acm");
    expect(action()).toBeDisabled();
    await user.type(field, "e");
    expect(action()).toBeEnabled();
    await user.type(field, "s");
    expect(action()).toBeDisabled();
    await user.type(field, "{Backspace}");
    await user.click(action());
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("clears the typed text when it opens again", async () => {
    const user = userEvent.setup();
    renderIn(<DeleteTeam />);
    await user.click(screen.getByRole("button", { name: "Delete team" }));
    await user.type(await screen.findByRole("textbox"), "acme");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Delete team" }));
    expect(await screen.findByRole("textbox")).toHaveValue("");
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<DeleteTeam />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Delete team" }));
    await screen.findByRole("alertdialog");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
