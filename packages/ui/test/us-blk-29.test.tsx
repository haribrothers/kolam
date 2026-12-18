import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Onboarding02, type Onboarding02Props } from "../blocks/onboarding-02/onboarding-02";
import { lumen } from "../blocks/onboarding-02/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-29 Getting-started checklist (%s)", (name) => {
  const show = (props: Onboarding02Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Onboarding02 {...props} />
      </PrimitivesProvider>,
    );
  const step = (title: string) => {
    const item = screen
      .getAllByRole("listitem")
      .find((entry) => entry.textContent?.includes(title));
    if (!item) throw new Error(`There is no step ${title}`);
    return within(item);
  };

  it("shows 3/5 in a ring beside the heading, with the steps left and their minutes", () => {
    const { container } = show();
    const ring = container.querySelector("[data-slot=onboarding-02-ring]");
    expect(ring).toHaveTextContent("3/5");
    expect(ring?.querySelector("[role=progressbar]")).toHaveAttribute("aria-valuenow", "60");
    expect(screen.getByText("3 of 5 steps done")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Get started with Lumen" })).toBeVisible();
    expect(screen.getByText("2 steps left, about 6 minutes")).toBeVisible();
  });

  it("ticks and strikes through the steps that are done", () => {
    show();
    for (const { title, done } of lumen.steps) {
      const text = step(title).getByText(title, { exact: false });
      expect(text.classList.contains("line-through"), title).toBe(done);
      const box =
        document.querySelectorAll("[data-slot=checkbox]")[
          lumen.steps.findIndex((entry) => entry.title === title)
        ];
      expect(box, title).toHaveAttribute("aria-checked", String(done));
      // The tick is a picture: nothing to tab to or to change.
      expect(box?.closest("[inert]")).not.toBeNull();
      expect(step(title).queryByText("Done:") !== null, title).toBe(done);
      expect(step(title).queryByRole("button") === null, title).toBe(done);
    }
  });

  it("calls an open step's onAction from its link", async () => {
    const onAction = vi.fn();
    show({
      steps: lumen.steps.map((entry) => ({ ...entry, onAction: () => onAction(entry.title) })),
    });
    await userEvent.click(screen.getByRole("button", { name: "Start building" }));
    await userEvent.click(screen.getByRole("button", { name: "Set up" }));
    expect(onAction.mock.calls).toEqual([
      ["Build your first dashboard"],
      ["Turn on weekly email digest"],
    ]);
  });

  it("removes the checklist and calls onHide from Hide", async () => {
    const onHide = vi.fn();
    const { container } = show({ onHide });
    await userEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(onHide).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-part=checklist]")).toBeNull();
    expect(container.querySelector("[data-part=tip]")).not.toBeNull();
  });

  it("calls onTry from the tip", async () => {
    const onTry = vi.fn();
    const { container } = show({ onTry });
    const tip = container.querySelector<HTMLElement>("[data-part=tip]");
    expect(tip).toHaveAttribute("data-mode", "dark");
    expect(tip).toHaveTextContent("Press ⌘K anywhere to jump to a dashboard, metric or teammate.");
    await userEvent.click(screen.getByRole("button", { name: "Try it" }));
    expect(onTry).toHaveBeenCalledOnce();
  });

  it("says You’re all set, with Hide, once every step is done", async () => {
    const { container } = show({ steps: lumen.steps.map((entry) => ({ ...entry, done: true })) });
    expect(screen.getByRole("heading", { name: "You’re all set" })).toBeVisible();
    expect(container.querySelector("[data-slot=onboarding-02-ring]")).toHaveTextContent("5/5");
    await userEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(container).toBeEmptyDOMElement();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-29 onboarding-02 as a registry block", () => {
  it("uses every component it imports and nothing else, so no Pro item", async () =>
    expectUsesMatchImports("onboarding-02", ["onboarding-02.tsx"], []));
});
