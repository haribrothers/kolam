import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { CardHeader, CardTitle } from "../card";
import { TiltCard, type TiltCardProps, TiltLayer } from ".";

afterEach(() => observeScreen.reset());

const show = (props: Partial<TiltCardProps> = {}) =>
  render(
    <TiltCard {...props}>
      <CardHeader>
        <CardTitle>Teak lounge set</CardTitle>
      </CardHeader>
      <TiltLayer depth={60} data-testid="layer">
        <button type="button">Add to basket</button>
      </TiltLayer>
    </TiltCard>,
  );
const root = () => document.querySelector("[data-slot=tilt-card]") as HTMLElement;
const plane = () => root().firstElementChild as HTMLElement;
const glare = () => root().querySelector("[data-glare]") as HTMLElement;
/** How far the card leans now, as a share of its most, and that most. */
const lean = () => {
  const [, share, most] = /,\s*calc\(([\d.]+) \* (.+?)\)\)/.exec(plane().style.transform) ?? [];
  return { share: Number(share ?? 0), most };
};

/** Moves a pointer to a share of a card that is 300 by 200 px at the page's top left. */
function point(x: number, y: number, pointerType = "mouse") {
  root().getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 }) as DOMRect;
  fireEvent.pointerMove(root(), { clientX: 300 * x, clientY: 200 * y, pointerType });
}
const frames = () => act(() => new Promise((done) => setTimeout(done, 120)));

describe("US-MOT-29 TiltCard", () => {
  it("turns toward the pointer up to --tilt-max, rises by --depth-lift and lets go when it leaves", async () => {
    show();
    point(1, 0.5);
    await waitFor(() => expect(lean().share).toBeGreaterThan(0.99));
    expect(plane().style.transform).toContain("var(--tilt-max, 8deg)");
    expect(plane().style.transform).toContain("var(--depth-lift, 24px)");
    // The right half is under the pointer, so the card turns round its upright line.
    expect(plane().style.transform).toMatch(/rotate3d\(-?0\.0000,1\.0000,0/);
    fireEvent.pointerLeave(root());
    await waitFor(() => expect(plane().style.transform).toBe(""));
    expect(root()).not.toHaveAttribute("data-moving");
  });

  it("lights the place under the pointer with a white glare at 15%", async () => {
    show();
    expect(root().style.getPropertyValue("--tilt-glare")).toBe("15.0%");
    expect(glare().className).toContain("var(--media-foreground)_var(--tilt-glare)");
    point(0.25, 0.5);
    await waitFor(() => expect(root().style.getPropertyValue("--tilt-lx")).toBe("25.00%"));
    expect(root().style.getPropertyValue("--tilt-ly")).toBe("50.00%");
  });

  it("settles at 4° while it has keyboard focus, and what is in it can still be used", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    const card = screen.getByRole("group", { name: "Teak lounge set" });
    expect(card).toHaveFocus();
    expect(card.className).toContain("focus-visible:[--tw-ring-shadow:var(--focus-ring)]");
    await waitFor(() => expect(lean().share).toBeCloseTo(0.5, 2));
    await user.tab();
    expect(screen.getByRole("button", { name: "Add to basket" })).toHaveFocus();
    expect(lean().share).toBeCloseTo(0.5, 2);
    await user.tab();
    await waitFor(() => expect(plane().style.transform).toBe(""));
  });

  it("lies flat under a finger and with reduced motion", async () => {
    show();
    point(1, 0.5, "touch");
    await frames();
    expect(plane().style.transform).toBe("");
  });

  it("doesn't move with reduced motion", async () => {
    systemReduces(true);
    show();
    point(1, 0.5);
    await frames();
    expect(plane().style.transform).toBe("");
    expect(root()).toHaveAttribute("data-still");
  });

  it("takes its glare off in high contrast and with reduced transparency", () => {
    show();
    for (const rule of [
      "contrast-more:hidden",
      "[[data-theme=high-contrast]_&]:hidden",
      "[@media(prefers-reduced-transparency:reduce)]:hidden",
    ])
      expect(glare().className).toContain(rule);
  });

  it("floats a TiltLayer above itself by its depth", () => {
    show();
    const layer = screen.getByTestId("layer");
    expect(layer.style.getPropertyValue("--tilt-layer-place")).toContain("* 60px");
    expect(layer.className).toContain("[transform:var(--tilt-layer-place)]");
  });

  it("turns over with the Turn over button or Enter, and only the side in front can be reached", async () => {
    const user = userEvent.setup();
    const onTurn = vi.fn();
    show({ back: <p>Oiled teak, made in Nilambur.</p>, onTurn });
    const [front, back] = root().querySelectorAll("[data-face]");
    expect(back).toHaveAttribute("inert");
    await user.click(screen.getAllByRole("button", { name: "Turn over" })[0] as HTMLElement);
    expect(onTurn).toHaveBeenLastCalledWith(true);
    expect(front).toHaveAttribute("inert");
    expect(back).not.toHaveAttribute("inert");
    expect(back?.querySelector("[data-turn-over]")).toHaveFocus();
    expect(screen.getByText("Showing the back")).toHaveAttribute("aria-live", "polite");
    (back as HTMLElement).focus();
    await user.keyboard("{Enter}");
    expect(onTurn).toHaveBeenLastCalledWith(false);
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ back: <p>Oiled teak.</p>, "aria-label": "Teak lounge set" });
    expect((await axe(container)).violations).toEqual([]);
  });
});
