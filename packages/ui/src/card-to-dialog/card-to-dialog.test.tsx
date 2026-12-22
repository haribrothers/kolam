import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { implementations } from "../dialog";
import { PrimitivesProvider } from "../primitives";
import { CardToDialog, type CardToDialogProps } from ".";

afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("style");
});

describe.each(Object.keys(implementations))("US-MOT-32 CardToDialog (%s)", (primitive) => {
  const show = (props: Partial<CardToDialogProps> = {}) =>
    render(
      <PrimitivesProvider value={primitive as "base-ui"}>
        <CardToDialog
          title="Casuarina House"
          description="Tarkarli"
          actions={<button type="button">Ask for dates</button>}
          {...props}
        >
          Four rooms behind the trees.
        </CardToDialog>
      </PrimitivesProvider>,
    );
  const opener = () => screen.getByRole("button", { name: "Open Casuarina House" });

  it("opens a dialog, moves focus into it, and gives it back to the card on Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    show({ onOpenChange });
    opener().focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Casuarina House" });
    expect(dialog).toHaveAccessibleDescription("Tarkarli");
    expect(dialog).toHaveTextContent("Four rooms behind the trees.");
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it("only cross-fades under reduced motion", async () => {
    systemReduces(true);
    show();
    await userEvent.click(opener());
    await screen.findByRole("dialog");
    expect(document.querySelector("[data-motion-ghost]")).toBeNull();
  });

  it("has no accessibility problems, closed or open", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(opener());
    const dialog = await screen.findByRole("dialog");
    expect((await axe(dialog)).violations).toEqual([]);
  });
});
