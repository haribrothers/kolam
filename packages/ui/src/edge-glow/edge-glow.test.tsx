import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { EdgeGlow, type EdgeGlowProps } from ".";

const animate = vi.fn((..._args: unknown[]) => ({ cancel() {} }) as unknown as Animation);
afterEach(() => {
  observeScreen.reset();
  animate.mockClear();
  Reflect.deleteProperty(Element.prototype, "animate");
  Reflect.deleteProperty(Element.prototype, "getAnimations");
});

/** Three cards of 100 by 100 px in a row, 20 px apart. */
const show = (props: Partial<EdgeGlowProps> = {}) => {
  const shown = render(
    <>
      {["Door", "Lamp", "Loom"].map((name) => (
        <EdgeGlow key={name} data-testid={name} group {...props}>
          <a href={`#${name}`}>{name}</a>
        </EdgeGlow>
      ))}
    </>,
  );
  ["Door", "Lamp", "Loom"].forEach((name, index) => {
    card(name).getBoundingClientRect = () =>
      ({ left: index * 120, top: 0, width: 100, height: 100 }) as DOMRect;
  });
  return shown;
};
const card = (name: string) => screen.getByTestId(name);
const lit = (name: string) =>
  ["--k-x", "--k-y", "--k-on"].map((key) => card(name).style.getPropertyValue(key));

describe("US-MOT-31 EdgeGlow", () => {
  it("shares one light across the borders of every card in the group", async () => {
    show({ size: 100 });
    fireEvent.pointerMove(window, { clientX: 110, clientY: 40, pointerType: "mouse" });
    // One place on the page, as each card sees it: between the first two, too far from the third.
    await waitFor(() => expect(lit("Door")).toEqual(["110.0px", "40.0px", "1"]));
    expect(lit("Lamp")).toEqual(["-10.0px", "40.0px", "1"]);
    expect(lit("Loom")[2]).toBe("0");
    expect(card("Door").style.getPropertyValue("--k-glow")).toBe("var(--accent)");
  });

  it("lights only the card under the pointer without group", () => {
    show({ group: false });
    fireEvent.pointerMove(card("Door"), { clientX: 30, clientY: 20, pointerType: "mouse" });
    expect(lit("Door")).toEqual(["30.0px", "20.0px", "1"]);
    expect(lit("Lamp")[2]).toBe("");
  });

  it('follows an outline of the Dev\'s own with shape="svg"', () => {
    show({ shape: "svg", outline: "M0 0H10V10Z", viewBox: "0 0 10 10" });
    const lines = card("Door").querySelectorAll("path");
    expect([...lines].map((line) => line.getAttribute("d"))).toEqual([
      "M0 0H10V10Z",
      "M0 0H10V10Z",
    ]);
  });

  it("sends a ring of light from the click across the card and to its neighbours' edges", () => {
    Element.prototype.animate = animate as never;
    Element.prototype.getAnimations = () => [];
    show();
    fireEvent.click(card("Door"), { clientX: 80, clientY: 50, detail: 1 });
    const starts = animate.mock.calls.map(
      ([steps]) => String((steps as Keyframe[])[0]?.transform).split(" scale")[0],
    );
    // The edge and the face of the card itself, then only the edge of each other one.
    expect(starts).toEqual([
      "translate(80.0px, 50.0px)",
      "translate(80.0px, 50.0px)",
      "translate(-40.0px, 50.0px)",
      "translate(-160.0px, 50.0px)",
    ]);
  });

  it("sends no ring with pulse off", () => {
    Element.prototype.animate = animate as never;
    show({ pulse: false });
    fireEvent.click(card("Door"), { clientX: 80, clientY: 50, detail: 1 });
    expect(animate).not.toHaveBeenCalled();
  });

  it("plays its art while hovered or focused, and lets it rest otherwise", async () => {
    show({ art: <svg data-testid="art" /> });
    expect(screen.getAllByTestId("art")).toHaveLength(3);
    expect(card("Door")).not.toHaveAttribute("data-playing");
    fireEvent.pointerEnter(card("Door"), { pointerType: "mouse" });
    expect(card("Door")).toHaveAttribute("data-playing");
    fireEvent.pointerLeave(card("Door"));
    expect(card("Door")).not.toHaveAttribute("data-playing");
    await userEvent.tab();
    expect(card("Door")).toHaveAttribute("data-playing");
    await userEvent.tab();
    expect(card("Door")).not.toHaveAttribute("data-playing");
  });

  it("plays its art in view on a touch screen", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    show({ art: <svg /> });
    expect(card("Lamp")).not.toHaveAttribute("data-playing");
    act(() => observeScreen.show(card("Lamp")));
    expect(card("Lamp")).toHaveAttribute("data-playing");
  });

  it("keeps the light still under reduced motion: at the top, on at once, with no ring", () => {
    systemReduces(true);
    Element.prototype.animate = animate as never;
    show({ art: <svg /> });
    fireEvent.pointerEnter(card("Door"), { pointerType: "mouse" });
    fireEvent.pointerMove(card("Door"), { clientX: 30, clientY: 20, pointerType: "mouse" });
    expect(lit("Door")).toEqual(["", "", "1"]);
    expect(card("Door")).not.toHaveAttribute("data-playing");
    fireEvent.click(card("Door"), { clientX: 80, clientY: 50, detail: 1 });
    expect(animate).not.toHaveBeenCalled();
  });

  it("turns its border lights off in high contrast", () => {
    show();
    const rings = card("Door").querySelectorAll<HTMLElement>(":scope > [aria-hidden=true]");
    expect(rings.length).toBeGreaterThan(1);
    for (const ring of rings) expect(ring.className).toContain("contrast-more:hidden");
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ art: <svg /> });
    expect((await axe(container)).violations).toEqual([]);
  });
});
