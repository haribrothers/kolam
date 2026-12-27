import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { EdgeTrace, type EdgeTraceProps } from ".";
import { edgeTraceDefaults } from "./styles";

let calls: Record<string, number>;
beforeEach(() => {
  calls = stubCanvas();
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(356);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(256);
});
afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

const show = (props: Partial<EdgeTraceProps> = {}) =>
  render(
    <EdgeTrace data-testid="plan" {...props}>
      <p>Studio</p>
    </EdgeTrace>,
  );
const plan = () => screen.getByTestId("plan");
const layer = () => plan().querySelector("canvas")?.parentElement as HTMLElement;
const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));

describe("US-MOT-31 EdgeTrace", () => {
  it("goes round once every 6 seconds, in the accent colour", () => {
    expect(edgeTraceDefaults).toMatchObject({ style: "beam", lap: 6, color: "accent" });
  });

  it("keeps the card's own border and lies over it, out of reach and out of the layout", () => {
    show();
    expect(plan()).toHaveAttribute("data-slot", "card");
    expect(layer()).toHaveAttribute("aria-hidden", "true");
    expect(layer().className).toContain("absolute");
    expect(layer().className).toContain("pointer-events-none");
  });

  it.each(["beam", "electric", "star"] as const)("draws its %s style", async (style) => {
    show({ style });
    act(() => observeScreen.show(plan()));
    await waitFor(() => expect(calls.createConicGradient).toBeGreaterThan(0));
    expect(plan()).toHaveAttribute("data-trace", style);
  });

  it("plays only while it is on screen", async () => {
    show();
    act(() => observeScreen.show(plan()));
    await waitFor(() => expect(calls.stroke).toBeGreaterThan(40));
    act(() => observeScreen.hide(plan()));
    await wait(60);
    const drawn = calls.stroke;
    await wait(150);
    expect(calls.stroke).toBe(drawn);
  });

  it("stays still under reduced motion, its light drawn once", async () => {
    systemReduces(true);
    show();
    act(() => observeScreen.show(plan()));
    await waitFor(() => expect(calls.stroke).toBeGreaterThan(0));
    await wait(80);
    const drawn = calls.stroke;
    await wait(150);
    expect(calls.stroke).toBe(drawn);
    expect(plan()).toHaveAttribute("data-still");
  });

  it("is off in high contrast, so the card keeps its normal border", () => {
    show();
    expect(layer().className).toContain("contrast-more:hidden");
    expect(layer().className).toContain("[[data-theme=high-contrast]_&]:hidden");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
