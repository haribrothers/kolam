import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { PulliGlobe, type PulliGlobeProps } from ".";
import { pulliGlobePresets } from "./presets";
import { arcLift, dotsApart, isLand, spreadDots } from "./pulli-globe-land.engine";

const degree = Math.PI / 180;
const land = (lat: number, lng: number) => isLand(lng * degree, lat * degree);
const points = [
  { id: "kochi", lat: 9.9, lng: 76.3, label: "Kochi", note: "The workshop" },
  { id: "lisbon", lat: 38.7, lng: -9.1, label: "Lisbon" },
  { id: "auckland", lat: -36.8, lng: 174.8, label: "Auckland" },
  { id: "quiet", lat: 0, lng: 0 },
];
const arcs = [
  { from: "kochi", to: "lisbon" },
  { from: "kochi", to: "nowhere" },
];
const show = (props: Partial<PulliGlobeProps> = {}) =>
  render(<PulliGlobe points={points} arcs={arcs} label="Customers" {...props} />);
const region = () => screen.getByRole("region", { name: "Customers" });
const point = (name: string) => screen.getByRole("button", { name });
/** How far a point is from the middle of the ball, in px. */
const offCentre = (name: string) => {
  const [x = 0, y = 0] = (point(name).style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
  const size = screen.getByRole("group", { name: "Globe" }).style.getPropertyValue("--globe-size");
  const radius = Number.parseFloat(size) / 2;
  return [x - radius, y - radius] as const;
};

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

describe("US-MOT-44 PulliGlobe's map", () => {
  it("knows land from sea", () => {
    for (const [lat, lng] of [
      [20, 78],
      [40, -100],
      [-10, -55],
      [5, 20],
      [-25, 135],
      [60, 100],
      [-85, 0],
    ])
      expect(land(lat ?? 0, lng ?? 0), `${lat}, ${lng}`).toBe(true);
    for (const [lat, lng] of [
      [0, -150],
      [30, -45],
      [-30, 80],
      [0, -20],
      [-60, 0],
      [15, 65],
      [88, 0],
    ])
      expect(land(lat ?? 0, lng ?? 0), `${lat}, ${lng}`).toBe(false);
  });

  it("spreads its dots as evenly at the poles as at the middle", () => {
    const dots = spreadDots(0.05, false);
    const heights = Array.from({ length: dots.length / 4 }, (_, at) => dots[at * 4 + 1] ?? 0);
    // Bands of the same height on a ball have the same area.
    const bands = [-0.95, -0.55, -0.15, 0.25, 0.65].map(
      (from) => heights.filter((y) => y >= from && y < from + 0.3).length,
    );
    expect(Math.max(...bands) - Math.min(...bands)).toBeLessThanOrEqual(2);
  });

  it("leaves the sea clear with landOnly, and marks it without", () => {
    const kinds = (landOnly: boolean) => {
      const dots = spreadDots(0.08, landOnly);
      return new Set(Array.from({ length: dots.length / 4 }, (_, at) => dots[at * 4 + 3]));
    };
    expect(kinds(true)).toEqual(new Set([1]));
    expect(kinds(false)).toEqual(new Set([0, 1]));
  });

  it("puts large dots further apart, and lifts long arcs higher", () => {
    expect(dotsApart(4, 200)).toBeGreaterThan(dotsApart(1, 200));
    expect(arcLift(0.35, 2)).toBeGreaterThan(arcLift(0.35, 0.3));
    expect(arcLift(0.35, 3)).toBeLessThanOrEqual(0.35);
  });
});

describe("US-MOT-44 PulliGlobe", () => {
  it("is named, and lists its points and what its arcs join", () => {
    show();
    const rows = within(region()).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Kochi, The workshop",
      "Lisbon",
      "Auckland",
      "quiet",
      "Kochi to Lisbon",
    ]);
  });

  it("makes a button of each point with a label", () => {
    show();
    const globe = screen.getByRole("group", { name: "Globe" });
    expect(within(globe).getAllByRole("button")).toHaveLength(3);
  });

  it("turns to a focused point and shows its card, which Escape hides", () => {
    systemReduces(true);
    show();
    act(() => point("Auckland").focus());
    fireEvent.click(point("Auckland"));
    const [x, y] = offCentre("Auckland");
    expect(Math.hypot(x, y)).toBeLessThan(2);
    const card = within(region()).getAllByText("Auckland")[0]?.parentElement;
    expect(card?.className).not.toContain("opacity-0");
    fireEvent.keyDown(point("Auckland"), { key: "Escape" });
    expect(card?.className).toContain("opacity-0");
  });

  it("shows a point's card under a mouse", () => {
    show();
    fireEvent.pointerEnter(point("Kochi, The workshop"), { pointerType: "mouse" });
    const card = screen.getByText("The workshop").parentElement;
    expect(card).toHaveTextContent("KochiThe workshop");
    expect(card?.className).not.toContain("opacity-0");
    fireEvent.pointerLeave(point("Kochi, The workshop"));
    expect(card?.className).toContain("opacity-0");
  });

  it("faces the point `focus` names, and turns when that changes", () => {
    systemReduces(true);
    const { rerender } = show({ focus: "lisbon" });
    expect(Math.hypot(...offCentre("Lisbon"))).toBeLessThan(2);
    rerender(<PulliGlobe points={points} arcs={arcs} label="Customers" focus="auckland" />);
    expect(Math.hypot(...offCentre("Auckland"))).toBeLessThan(2);
  });

  it("turns with the buttons and the arrow keys", () => {
    systemReduces(true);
    show({ focus: "kochi" });
    fireEvent.click(screen.getByRole("button", { name: "Turn right" }));
    expect(offCentre("Kochi, The workshop")[0]).toBeGreaterThan(40);
    fireEvent.click(screen.getByRole("button", { name: "Turn left" }));
    expect(Math.abs(offCentre("Kochi, The workshop")[0])).toBeLessThan(2);
    fireEvent.keyDown(screen.getByRole("group", { name: "Globe" }), { key: "ArrowLeft" });
    expect(offCentre("Kochi, The workshop")[0]).toBeLessThan(-40);
  });

  it("shows a still picture with reduced motion and without WebGL2", async () => {
    systemReduces(true);
    const { unmount } = show();
    expect(region()).toHaveAttribute("data-state", "still");
    unmount();
    systemReduces(false);
    show();
    expect(region()).toHaveAttribute("data-state", "waiting");
    const stage = screen.getByRole("group", { name: "Globe" }).parentElement as Element;
    act(() => observeScreen.show(stage));
    await waitFor(() => expect(region()).toHaveAttribute("data-state", "still"));
  });

  it("draws 40 points at most", () => {
    show({
      points: Array.from({ length: 60 }, (_, at) => ({
        id: `${at}`,
        lat: at,
        lng: at,
        label: `P${at}`,
      })),
      arcs: [],
    });
    expect(within(region()).getAllByRole("listitem")).toHaveLength(40);
  });

  it.each(Object.keys(pulliGlobePresets))("passes axe with the preset %s", async (preset) => {
    systemReduces(true);
    const { container } = show({ preset: preset as keyof typeof pulliGlobePresets });
    expect((await axe(container)).violations).toEqual([]);
  });
});
