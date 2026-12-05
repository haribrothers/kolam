import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  HoverCard,
  HoverCardContent,
  type HoverCardProps,
  HoverCardTrigger,
  implementations,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

function Asha(props: Partial<HoverCardProps>) {
  return (
    <p>
      Assigned to{" "}
      <HoverCard {...props}>
        <HoverCardTrigger href="/people/asha">@asha</HoverCardTrigger>
        <HoverCardContent>
          <p>Asha Kumar</p>
          <p>Design lead · Acme</p>
        </HoverCardContent>
      </HoverCard>{" "}
      <a href="/next">Next</a>
    </p>
  );
}

// Real time: the primitives run their own timers.
const advance = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const card = () => screen.queryByText("Asha Kumar");

describe.each(eachPrimitive(implementations))("US-CMP-14 HoverCard (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);
  const setup = () => userEvent.setup();

  it("opens 600 ms after the link is hovered and closes 300 ms after the pointer leaves", async () => {
    const user = setup();
    renderIn(<Asha />);
    const link = screen.getByRole("link", { name: "@asha" });
    await user.hover(link);
    await advance(450);
    expect(card()).toBeNull();
    await advance(350);
    expect(card()).toBeVisible();
    await user.unhover(link);
    await advance(150);
    expect(card()).not.toBeNull();
    await advance(400);
    expect(card()).toBeNull();
  });

  it("opens 600 ms after the link is focused and closes 300 ms after focus leaves", async () => {
    const user = setup();
    renderIn(<Asha />);
    await user.tab();
    expect(screen.getByRole("link", { name: "@asha" })).toHaveFocus();
    await advance(450);
    expect(card()).toBeNull();
    await advance(350);
    expect(card()).toBeVisible();
    await user.tab();
    expect(screen.getByRole("link", { name: "Next" })).toHaveFocus();
    await advance(150);
    expect(card()).not.toBeNull();
    await advance(400);
    expect(card()).toBeNull();
  });

  it("follows openDelay and closeDelay", async () => {
    const user = setup();
    renderIn(<Asha openDelay={100} closeDelay={0} />);
    const link = screen.getByRole("link", { name: "@asha" });
    await user.hover(link);
    await advance(150);
    expect(card()).toBeVisible();
    await user.unhover(link);
    await advance(50);
    expect(card()).toBeNull();
  });

  it("closes on Esc", async () => {
    const user = setup();
    renderIn(<Asha />);
    await user.tab();
    await advance(700);
    expect(card()).toBeVisible();
    await user.keyboard("{Escape}");
    await advance(50);
    expect(card()).toBeNull();
  });

  it("is 280 px wide", async () => {
    renderIn(<Asha defaultOpen />);
    await advance(10);
    const content = document.querySelector("[data-slot=hover-card-content]") as HTMLElement;
    expect(content.className.split(" ")).toContain("w-70");
  });

  it("has no axe violations, closed and open", async () => {
    const { container, unmount } = renderIn(<Asha />);
    expect((await axe(container)).violations).toEqual([]);
    unmount();
    renderIn(<Asha defaultOpen />);
    await screen.findAllByText("Asha Kumar");
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
