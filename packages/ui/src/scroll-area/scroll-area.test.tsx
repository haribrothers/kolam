import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, ScrollArea } from ".";

// jsdom has no layout: while `tall` is set, the viewport reports 600 px of content in a 200 px box.
let tall = true;
beforeEach(() => {
  Element.prototype.getAnimations ??= () => [];
  tall = true;
  const size = (outer: number, inner: number) =>
    function (this: HTMLElement) {
      return tall && this.getAttribute("data-slot") === "scroll-area-viewport" ? outer : inner;
    };
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(size(600, 0));
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(size(200, 0));
});
afterEach(() => vi.restoreAllMocks());

const viewport = () => screen.getByRole("region", { name: "Releases" });

function Releases(props: { fade?: boolean }) {
  return (
    <ScrollArea aria-label="Releases" className="h-52" {...props}>
      <ul>
        {Array.from({ length: 20 }, (_, i) => (
          <li key={`v${String(i)}`}>{`v1.${String(i)}.0`}</li>
        ))}
      </ul>
    </ScrollArea>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-29 ScrollArea (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("lets the viewport take focus with Tab when its content overflows", async () => {
    const user = userEvent.setup();
    renderIn(
      <>
        <button type="button">Before</button>
        <Releases />
      </>,
    );
    await waitFor(() => expect(viewport()).toHaveAttribute("tabindex", "0"));
    await user.tab();
    await user.tab();
    expect(viewport()).toHaveFocus();
    expect(viewport().className).toMatch(/focus-visible:ring-2/);
  });

  it("keeps the viewport out of the Tab order when nothing overflows", async () => {
    tall = false;
    const user = userEvent.setup();
    renderIn(
      <>
        <button type="button">Before</button>
        <ScrollArea aria-label="Note">
          <p>Short.</p>
        </ScrollArea>
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("fades the edges that have more content past them", async () => {
    renderIn(<Releases />);
    await waitFor(() => expect(viewport()).toHaveAttribute("data-fade-bottom"));
    expect(viewport()).not.toHaveAttribute("data-fade-top");
    expect(viewport().className).toMatch(/data-fade-bottom:mask-b-from-/);
    act(() => {
      viewport().scrollTop = 400;
      fireEvent.scroll(viewport());
    });
    await waitFor(() => expect(viewport()).toHaveAttribute("data-fade-top"));
    expect(viewport()).not.toHaveAttribute("data-fade-bottom");
  });

  it("never fades with fade={false}", async () => {
    renderIn(<Releases fade={false} />);
    await waitFor(() => expect(viewport()).toHaveAttribute("tabindex", "0"));
    expect(viewport()).not.toHaveAttribute("data-fade-bottom");
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(<Releases />);
    await waitFor(() => expect(viewport()).toHaveAttribute("tabindex", "0"));
    expect((await axe(container)).violations).toEqual([]);
  });
});
