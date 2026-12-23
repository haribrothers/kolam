import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Orbit, type OrbitProps } from ".";
import { orbitPresets } from "./presets";

afterEach(() => observeScreen.reset());

const items = [
  { label: "Mail", href: "#mail" },
  { label: "Files", onSelect: vi.fn() },
  { label: "People" },
  { label: "Search" },
];
const show = (props: Partial<OrbitProps> = {}) =>
  render(<Orbit items={items} label="Works with" center={<b>Teak</b>} {...props} />);
const orbit = () => document.querySelector("[data-slot=orbit]") as HTMLElement;
const box = () => screen.getByRole("group", { name: "Works with" });
const places = () => within(orbit()).getAllByRole("listitem");
const spots = () => places().map((place) => place.style.transform);

describe("US-MOT-34 Orbit", () => {
  it("sets the items round the middle, each upright", () => {
    show();
    expect(screen.getByText("Teak")).toBeInTheDocument();
    expect(new Set(spots()).size).toBe(4);
    for (const place of spots()) expect(place).not.toContain("rotate");
  });

  it("goes round on its own, and stops off screen and in a hidden tab", async () => {
    show();
    const before = spots();
    expect(orbit()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.show(orbit()));
    expect(orbit()).toHaveAttribute("data-playing");
    await waitFor(() => expect(spots()).not.toEqual(before));
    act(() => observeScreen.hideTab());
    expect(orbit()).not.toHaveAttribute("data-playing");
  });

  it("holds under the pointer and with focus inside, so an item can be clicked", async () => {
    show();
    act(() => observeScreen.show(orbit()));
    fireEvent.pointerEnter(box(), { pointerType: "mouse" });
    expect(orbit()).not.toHaveAttribute("data-playing");
    fireEvent.pointerLeave(box());
    expect(orbit()).toHaveAttribute("data-playing");
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Mail" })).toHaveFocus();
    expect(orbit()).not.toHaveAttribute("data-playing");
  });

  it("makes an item a link, a button or a picture", async () => {
    show();
    expect(screen.getByRole("link", { name: "Mail" })).toHaveAttribute("href", "#mail");
    await userEvent.click(screen.getByRole("button", { name: "Files" }));
    expect(items[1]?.onSelect).toHaveBeenCalledOnce();
    expect(screen.getByRole("img", { name: "People" })).toBeInTheDocument();
  });

  it("shows a pause button that stops it", async () => {
    show();
    act(() => observeScreen.show(orbit()));
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(orbit()).not.toHaveAttribute("data-playing");
  });

  it("splits the items over two rings", () => {
    show();
    const one = spots();
    document.body.replaceChildren();
    show({ rings: 2 });
    expect(spots()).not.toEqual(one);
    expect(document.querySelectorAll("svg ellipse[pathLength]")).toHaveLength(2);
  });

  it("makes the items at the back of an ellipse smaller and dimmer, and passes them behind", () => {
    show({ path: "ellipse", tilt: 0, depth: 0.6 });
    // The first starts at the back and the third at the front.
    const [back, , front] = places();
    expect(back?.style.transform).toContain("scale(0.67)");
    expect(front?.style.transform).toContain("scale(1)");
    expect(Number(back?.style.opacity)).toBeLessThan(Number(front?.style.opacity));
    expect(Number(back?.style.zIndex)).toBeLessThan(500);
    expect(Number(front?.style.zIndex)).toBeGreaterThan(500);
  });

  it("takes a path of the developer's own", () => {
    show({ path: "M0 0H40L20 34Z" });
    expect(orbit()).toHaveAttribute("data-path", "custom");
    expect(document.querySelector("svg path")).toBeInTheDocument();
  });

  it("draws the path only with showPath", () => {
    show({ showPath: false });
    expect(orbit().querySelector("svg ellipse")).toBeNull();
  });

  it("turns with a drag and with the arrow keys", async () => {
    show();
    act(() => observeScreen.show(orbit()));
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    const before = spots();
    act(() => box().focus());
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(spots()).not.toEqual(before));
    const turned = spots();
    const at = (x: number, y: number) => ({ pointerId: 1, clientX: x, clientY: y });
    fireEvent.pointerDown(box(), at(160, 0));
    fireEvent.pointerMove(box(), at(150, 40));
    fireEvent.pointerMove(box(), at(110, 110));
    await waitFor(() => expect(spots()).not.toEqual(turned));
    expect(box().className).toContain("touch-pan-y");
  });

  it("stands still under reduced motion, with nothing to pause", () => {
    systemReduces(true);
    show();
    act(() => observeScreen.show(orbit()));
    expect(orbit()).toHaveAttribute("data-still");
    expect(orbit()).not.toHaveAttribute("data-playing");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
  });

  it("changes the path and the look with each preset", () => {
    const looks = Object.keys(orbitPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as OrbitProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
